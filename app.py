
import os
import json
import logging

from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
from google import genai
from google.genai import types


# =====================================================
# 1. CONFIGURATION
# =====================================================

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("DocSafeVault")

app = Flask(__name__)

# Allow frontend running on VS Code Live Server
CORS(
    app,
    resources={
        r"/*": {
            "origins": [
                "http://127.0.0.1:5500",
                "http://localhost:5500"
            ]
        }
    }
)

# Maximum total request size: 25 MB
app.config["MAX_CONTENT_LENGTH"] = 25 * 1024 * 1024

# Keep your existing Gemini model configuration
MODEL_NAME = "gemini-3.5-flash-lite"

# Individual file size limit: 5 MB
MAX_FILE_SIZE = 5 * 1024 * 1024

ALLOWED_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg"
}


# =====================================================
# 2. GEMINI INITIALIZATION
# =====================================================

api_key = os.getenv("GEMINI_API_KEY", "").strip()

if not api_key:
    raise ValueError(
        "GEMINI_API_KEY missing. Please check your .env file."
    )

client = genai.Client(api_key=api_key)


# =====================================================
# 3. COMMON FILE VALIDATION
# =====================================================

def validate_file(uploaded_file):

    if not uploaded_file or not uploaded_file.filename:
        raise ValueError("Please upload a document.")

    filename = secure_filename(uploaded_file.filename)

    extension = os.path.splitext(filename)[1].lower()

    if extension not in ALLOWED_TYPES:
        raise ValueError(
            f"Unsupported file format: {filename}"
        )

    file_data = uploaded_file.read()

    if not file_data:
        raise ValueError(
            f"{filename} is empty."
        )

    if len(file_data) > MAX_FILE_SIZE:
        raise ValueError(
            f"{filename} exceeds the 5 MB file limit."
        )

    mime_type = ALLOWED_TYPES[extension]

    return filename, file_data, mime_type


# =====================================================
# 4. HOME / API HEALTH CHECK
# =====================================================

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "message": "DocSafe Vault API is running.",
        "status": "online"
    }), 200


# =====================================================
# 5. DOCUMENT CONSISTENCY VERIFICATION
# =====================================================

@app.route("/verify", methods=["POST"])
def verify_documents():

    try:

        uploaded_files = request.files.getlist("documents")

        if len(uploaded_files) < 2:
            return jsonify({
                "error": "Please upload at least 2 documents."
            }), 400

        document_parts = []
        document_names = []

        for uploaded_file in uploaded_files:

            if not uploaded_file.filename:
                continue

            filename, file_data, mime_type = validate_file(
                uploaded_file
            )

            document_names.append(filename)

            document_parts.append(
                types.Part.from_bytes(
                    data=file_data,
                    mime_type=mime_type
                )
            )

            logger.info(
                "Received document: %s (%s bytes)",
                filename,
                len(file_data)
            )

        if len(document_parts) < 2:
            return jsonify({
                "error": "At least 2 valid documents are required."
            }), 400

        filenames_text = "\n".join(
            f"{i + 1}. {name}"
            for i, name in enumerate(document_names)
        )

        prompt = f"""
You are the document consistency analysis engine
for DocSafe Vault.

Analyze the attached documents and compare information
across them.

DOCUMENT FILENAMES:
{filenames_text}

Compare:
- Full name
- Date of birth
- Address
- Gender, where relevant
- Document numbers, where relevant
- Other shared personal details

RULES:
1. Associate every value with the correct filename.
2. Do not treat missing information as a mismatch.
3. Do not invent or guess information.
4. Ignore harmless capitalization and formatting differences.
5. Mark unreadable or uncertain information as uncertain.
6. A mismatch is not proof of fraud.
7. Never claim that a document is genuine or officially verified.

Return JSON in this structure:

{{
    "overall_status": "Match",
    "summary": "Short explanation.",
    "matched_information": [],
    "unmatched_information": [],
    "missing_information": [],
    "uncertain_information": []
}}

Use only Match, Mismatch, or Inconclusive
for overall_status.

Return only valid JSON.
"""

        logger.info(
            "Sending %s documents to Gemini model %s",
            len(document_parts),
            MODEL_NAME
        )

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[
                prompt,
                *document_parts
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.1
            )
        )

        if not response.text:
            raise ValueError(
                "Gemini returned an empty response."
            )

        result = json.loads(response.text)

        if not isinstance(result, dict):
            raise ValueError(
                "Gemini returned an invalid JSON structure."
            )

        if result.get("overall_status") not in [
            "Match",
            "Mismatch",
            "Inconclusive"
        ]:
            result["overall_status"] = "Inconclusive"

        result.setdefault(
            "summary",
            "Analysis completed."
        )

        result.setdefault("matched_information", [])
        result.setdefault("unmatched_information", [])
        result.setdefault("missing_information", [])
        result.setdefault("uncertain_information", [])

        logger.info(
            "Gemini document verification completed."
        )

        return jsonify(result), 200

    except ValueError as error:

        logger.warning(
            "Document verification validation error: %s",
            error
        )

        return jsonify({
            "error": str(error),
            "error_type": "ValidationError"
        }), 400

    except Exception as error:

        logger.exception(
            "DOCUMENT VERIFICATION FAILED"
        )

        return jsonify({
            "error": str(error),
            "error_type": type(error).__name__
        }), 500


# =====================================================
# 6. FILE SIZE ERROR HANDLER
# =====================================================

@app.errorhandler(413)
def file_too_large(error):

    return jsonify({
        "error": "Total upload size cannot exceed 25 MB."
    }), 413


# =====================================================
# 7. START FLASK SERVER
# =====================================================

if __name__ == "__main__":

    logger.info("Starting DocSafe Vault API...")

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
