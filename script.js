// ==========================================
// DOCSAFE VAULT - MAIN JAVASCRIPT
// ==========================================

// ---------- SUPABASE CONFIGURATION ----------

const SUPABASE_URL = "https://ysmotghhvpeindweeknp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_8NLdMXV2BdO3Hp_TA_dFYw_qbRc065n";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

const BUCKET_NAME = "doc-vault";
const API_URL = "http://127.0.0.1:5000";

let documents = [];
let verificationReport = null;


// ---------- AUTHENTICATION UI ----------

const authStyle = document.createElement("style");

authStyle.textContent = `
    #auth-screen {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: #f4f5f7;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        font-family: Arial, sans-serif;
    }

    .auth-card {
        background: white;
        padding: 35px;
        border-radius: 16px;
        width: 100%;
        max-width: 420px;
        box-shadow: 0 8px 30px rgba(0,0,0,.08);
    }

    .auth-card h1 {
        margin: 0 0 8px;
        color: #222;
    }

    .auth-card p {
        color: #666;
        margin-bottom: 24px;
    }

    .auth-card input {
        width: 100%;
        box-sizing: border-box;
        padding: 13px;
        margin: 8px 0 14px;
        border: 1px solid #ddd;
        border-radius: 8px;
        font-size: 15px;
    }

    .auth-card button {
        width: 100%;
        padding: 13px;
        border: 0;
        border-radius: 8px;
        background: #2563eb;
        color: white;
        font-size: 15px;
        cursor: pointer;
        margin-top: 8px;
    }

    .auth-card button:disabled {
        opacity: .6;
        cursor: wait;
    }

    #auth-toggle {
        background: transparent;
        color: #2563eb;
    }

    #auth-message {
        font-size: 14px;
        margin-top: 15px;
    }

    #logout-btn {
        margin: 15px;
        padding: 10px 15px;
        border: 0;
        border-radius: 8px;
        cursor: pointer;
    }

    #verification-progress {
        margin-top: 15px;
        font-weight: 500;
    }

    .report-section {
        margin-top: 20px;
        padding: 15px;
        background: #f7f8fa;
        border-radius: 10px;
    }

    .report-section li {
        margin: 8px 0;
    }
`;

document.head.appendChild(authStyle);


const authScreen = document.createElement("div");
authScreen.id = "auth-screen";

authScreen.innerHTML = `
    <div class="auth-card">
        <h1>DocSafe Vault</h1>

        <p id="auth-subtitle">
            Sign in to access your documents securely.
        </p>

        <form id="auth-form">

            <div id="name-field" style="display:none">
                <label>Full Name</label>
                <input
                    id="auth-name"
                    type="text"
                    placeholder="Enter your name"
                >
            </div>

            <label>Email Address</label>
            <input
                id="auth-email"
                type="email"
                placeholder="Enter your email"
                required
            >

            <label>Password</label>
            <input
                id="auth-password"
                type="password"
                placeholder="Enter password (min. 6 characters)"
                minlength="6"
                required
            >

            <button id="auth-submit" type="submit">
                Login
            </button>

        </form>

        <button id="auth-toggle" type="button">
            Don't have an account? Sign up
        </button>

        <div id="auth-message"></div>
    </div>
`;

document.body.appendChild(authScreen);


let isSignup = false;


document.getElementById("auth-toggle").addEventListener("click", () => {

    isSignup = !isSignup;

    document.getElementById("name-field").style.display =
        isSignup ? "block" : "none";

    document.getElementById("auth-subtitle").textContent =
        isSignup
            ? "Create your secure account."
            : "Sign in to access your documents securely.";

    document.getElementById("auth-submit").textContent =
        isSignup ? "Create Account" : "Login";

    document.getElementById("auth-toggle").textContent =
        isSignup
            ? "Already have an account? Login"
            : "Don't have an account? Sign up";

    document.getElementById("auth-message").textContent = "";
});


document.getElementById("auth-form").addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const fullName = document.getElementById("auth-name").value.trim();

    const submitButton = document.getElementById("auth-submit");
    const message = document.getElementById("auth-message");

    if (isSignup && !fullName) {
        message.textContent = "Please enter your full name.";
        return;
    }

    submitButton.disabled = true;
    message.textContent = "Please wait...";

    try {

        if (isSignup) {

            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: fullName
                    }
                }
            });

            if (error) throw error;

            if (data.session) {
                message.textContent = "Account created successfully!";
            } else {
                message.textContent =
                    "Account created. Check your email for confirmation if required.";
            }

        } else {

            const { error } = await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            message.textContent = "Login successful!";
        }

    } catch (error) {

        message.textContent = error.message;

    } finally {

        submitButton.disabled = false;
    }
});


// ---------- NAVIGATION ----------

function showPage(pageId) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    const selectedButton = document.querySelector(
        `.nav-btn[data-page="${pageId}"]`
    );

    if (selectedButton) {
        selectedButton.classList.add("active");
    }

    const titles = {
        dashboard: "Dashboard",
        documents: "My Documents",
        upload: "Upload Document",
        verification: "Document Verification"
    };

    const pageTitle = document.getElementById("page-title");

    if (pageTitle) {
        pageTitle.textContent = titles[pageId] || "DocSafe Vault";
    }
}


document.querySelectorAll(".nav-btn").forEach(button => {

    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });

});


// ---------- HELPER FUNCTIONS ----------

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);

}



// ---------- DOCUMENT DISPLAY ----------

function renderDocuments() {

    const documentList = document.getElementById("document-list");
    const recentDocuments = document.getElementById("recent-documents");

    if (!documentList || !recentDocuments) return;

    if (documents.length === 0) {

        documentList.innerHTML = "<p>No documents uploaded yet.</p>";
        recentDocuments.innerHTML = "<p>No recent documents.</p>";

    } else {

        documentList.innerHTML = documents.map(doc => {

            const isConsistent = doc.status === "Consistent";

            return `
                <div class="document-row">

                    <div class="document-info">
                        <div class="document-icon">📄</div>

                        <div>
                            <strong>${escapeHTML(doc.file_name)}</strong>
                            <p>${escapeHTML(doc.category)}</p>
                        </div>
                    </div>

                    <span class="status ${isConsistent ? "success" : "warning"}">
                        ${escapeHTML(doc.status)}
                    </span>
                    <div class="document-actions">

                        <button class="doc-action-btn"
                            data-action="preview"
                            data-path="${escapeHTML(doc.file_path)}">
                            Preview
                        </button>

                        <button class="doc-action-btn"
                            data-action="download"
                            data-path="${escapeHTML(doc.file_path)}">
                            Download
                        </button>

                        <button class="doc-action-btn delete-btn"
                            data-action="delete"
                            data-path="${escapeHTML(doc.file_path)}"
                            data-id="${escapeHTML(doc.id)}">
                            Delete
                        </button>

                    </div>
                </div>
            `;

        }).join("");


        recentDocuments.innerHTML = documents.slice(0, 3).map(doc => `
            <div class="document-row">

                <div class="document-info">
                    <div class="document-icon">📄</div>

                    <div>
                        <strong>${escapeHTML(doc.file_name)}</strong>
                        <p>${escapeHTML(doc.category)}</p>
                    </div>
                </div>

                <span class="status warning">
                    ${escapeHTML(doc.status)}
                </span>

            </div>
        `).join("");
    }


    const total = document.getElementById("total-count");
    const verified = document.getElementById("verified-count");
    const issues = document.getElementById("issues-count");

    if (total) total.textContent = documents.length;

    if (verified) {
        verified.textContent =
            documents.filter(doc => doc.status === "Consistent").length;
    }

    if (issues) {
        issues.textContent =
            documents.filter(doc => doc.status === "Issue Found").length;
    }
}


// ---------- LOAD DOCUMENTS ----------

async function loadDocuments() {

    const { data: { user }, error: authError } =
        await supabaseClient.auth.getUser();

    if (authError || !user) {

        documents = [];
        renderDocuments();
        return;
    }

    const { data, error } = await supabaseClient
        .from("documents")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

    if (error) {

        console.error("Error loading documents:", error.message);
        alert("Could not load documents: " + error.message);
        return;
    }

    documents = data || [];

    renderDocuments();
}


// ---------- PREVIEW, DOWNLOAD AND DELETE ----------

const documentListElement = document.getElementById("document-list");

if (documentListElement) {

    documentListElement.addEventListener("click", async (event) => {

        const button = event.target.closest(".doc-action-btn");

        if (!button) return;

        const action = button.dataset.action;
        const filePath = button.dataset.path;


        if (action === "delete") {

            const confirmDelete = confirm(
                "Are you sure you want to delete this document?"
            );

            if (!confirmDelete) return;

            try {

                const { error: storageError } = await supabaseClient
                    .storage
                    .from(BUCKET_NAME)
                    .remove([filePath]);

                if (storageError) throw storageError;

                const { error: databaseError } = await supabaseClient
                    .from("documents")
                    .delete()
                    .eq("id", button.dataset.id);

                if (databaseError) throw databaseError;

                alert("Document deleted successfully!");

                await loadDocuments();

            } catch (error) {

                alert("Delete failed: " + error.message);
            }

            return;
        }


        let previewTab = null;

        if (action === "preview") {
            previewTab = window.open("about:blank", "_blank");
        }

        try {

            const { data, error } = await supabaseClient
                .storage
                .from(BUCKET_NAME)
                .createSignedUrl(
                    filePath,
                    60,
                    action === "download" ? { download: true } : {}
                );

            if (error) throw error;

            if (action === "preview") {

                if (previewTab) {
                    previewTab.location.href = data.signedUrl;
                } else {
                    alert("Please allow pop-ups for document preview.");
                }
            }

            if (action === "download") {
                window.location.href = data.signedUrl;
            }

        } catch (error) {

            if (previewTab) previewTab.close();

            alert("Could not open document: " + error.message);
        }

    });
}


// ---------- FILE SELECTION ----------

const fileInput = document.getElementById("file-input");
const fileNameDisplay = document.getElementById("file-name");
const progressDisplay = document.getElementById("verification-progress");


if (fileInput) {

    fileInput.addEventListener("change", () => {

        const selectedFiles = Array.from(fileInput.files);

        if (selectedFiles.length === 0) {
            if (fileNameDisplay) {
                fileNameDisplay.textContent = "No files selected";
            }
            return;
        }

        if (fileNameDisplay) {
            fileNameDisplay.textContent = selectedFiles
                .map(file => file.name)
                .join(", ");
        }

    });
}


// ---------- DISPLAY VERIFICATION REPORT ----------

function displayVerificationReport(result) {
    const verificationList = document.getElementById("verification-list");
    if (!verificationList) return;

    verificationReport = result;

    const status = result.overall_status || "Inconclusive";
    const summary = result.summary || "The documents were compared, but no summary was provided.";
    const matched = Array.isArray(result.matched_information) ? result.matched_information : [];
    const unmatched = Array.isArray(result.unmatched_information) ? result.unmatched_information : [];
    const missing = Array.isArray(result.missing_information) ? result.missing_information : [];
    const uncertain = Array.isArray(result.uncertain_information) ? result.uncertain_information : [];

    const statusClass = status.toLowerCase() === "match" ? "match" :
        status.toLowerCase() === "mismatch" ? "mismatch" : "inconclusive";

    const showValues = (values) => {
        if (!Array.isArray(values)) return `<p>${escapeHTML(String(values ?? "Not provided"))}</p>`;
        if (!values.length) return `<p class="report-empty">No details provided.</p>`;
        return `<ul class="report-value-list">${values.map(entry => {
            if (typeof entry === "string") return `<li>${escapeHTML(entry)}</li>`;
            const filename = entry.filename || entry.file_name || "Document";
            const value = entry.value ?? entry.extracted_value ?? "Not available";
            return `<li><span class="report-file-name">${escapeHTML(filename)}</span><span class="report-file-value">${escapeHTML(String(value))}</span></li>`;
        }).join("")}</ul>`;
    };

    const matchedHTML = matched.length ? matched.map(item => {
        if (typeof item === "string") return `<article class="report-detail-card"><h5>Matched detail</h5><p>${escapeHTML(item)}</p></article>`;
        return `<article class="report-detail-card"><h5>${escapeHTML(item.field || "Matching information")}</h5>${showValues(item.values || item.document_values || [])}</article>`;
    }).join("") : `<p class="report-empty">No matching fields were identified.</p>`;

    const unmatchedHTML = unmatched.length ? unmatched.map(item => {
        if (typeof item === "string") return `<article class="report-detail-card"><h5>Mismatch</h5><p>${escapeHTML(item)}</p></article>`;
        return `<article class="report-detail-card"><h5>${escapeHTML(item.field || "Mismatched information")}</h5><p class="report-explain">The following documents contain different values:</p>${showValues(item.values || item.document_values || [])}</article>`;
    }).join("") : `<p class="report-empty">No mismatched fields were identified.</p>`;

    const missingHTML = missing.length ? missing.map(item => {
        if (typeof item === "string") return `<li>${escapeHTML(item)}</li>`;
        const field = item.field || "Information";
        const files = item.filenames || item.documents || [];
        return `<li><strong>${escapeHTML(field)}</strong><span>Not found in: ${escapeHTML(Array.isArray(files) ? files.join(", ") : String(files))}</span></li>`;
    }).join("") : `<li class="report-empty">No missing information was reported.</li>`;

    const uncertainHTML = uncertain.length ? uncertain.map(item => {
        if (typeof item === "string") return `<li>${escapeHTML(item)}</li>`;
        return `<li><strong>${escapeHTML(item.field || "Uncertain information")}</strong><span>${escapeHTML(item.reason || item.details || JSON.stringify(item))}</span></li>`;
    }).join("") : "";

    verificationList.innerHTML = `
        <div class="verification-report">
            <div class="report-overview ${statusClass}">
                <div><span class="report-eyebrow">OVERALL RESULT</span><h3>${escapeHTML(status)}</h3></div>
                <p>${escapeHTML(summary)}</p>
            </div>
            <div class="report-legend"><span><i class="legend-dot good"></i> Same information</span><span><i class="legend-dot bad"></i> Different information</span><span><i class="legend-dot missing"></i> Not present</span></div>
            <section class="report-section-card matched-section"><div class="report-section-heading"><span class="report-icon">✓</span><div><h4>What matched</h4><p>These details have the same value across the documents checked.</p></div><b>${matched.length}</b></div><div class="report-details">${matchedHTML}</div></section>
            <section class="report-section-card unmatched-section"><div class="report-section-heading"><span class="report-icon">!</span><div><h4>What did not match</h4><p>These details have different values. Review the documents listed below.</p></div><b>${unmatched.length}</b></div><div class="report-details">${unmatchedHTML}</div></section>
            <section class="report-section-card missing-section"><div class="report-section-heading"><span class="report-icon">−</span><div><h4>Information missing from some documents</h4><p>A missing field is not automatically a mismatch.</p></div><b>${missing.length}</b></div><ul class="report-missing-list">${missingHTML}</ul></section>
            ${uncertain.length ? `<section class="report-section-card uncertain-section"><div class="report-section-heading"><span class="report-icon">?</span><div><h4>Needs manual review</h4><p>AI could not confidently read or compare these details.</p></div><b>${uncertain.length}</b></div><ul class="report-missing-list">${uncertainHTML}</ul></section>` : ""}
            <p class="report-disclaimer">AI-assisted comparison only. This is not official document authentication. A mismatch is not proof of fraud.</p>
        </div>`;
}


// ---------- UPLOAD AND VERIFY MULTIPLE DOCUMENTS ----------

const uploadButton = document.getElementById("upload-btn");


if (uploadButton && fileInput) {

    uploadButton.addEventListener("click", async () => {

        const selectedFiles = Array.from(fileInput.files);

        const categoryElement = document.getElementById("doc-category");

        const category = categoryElement
            ? categoryElement.value
            : "Other";

        if (selectedFiles.length < 2) {

            alert("Please select at least 2 documents for comparison.");

            return;
        }

        const allowedTypes = [
            "application/pdf",
            "image/png",
            "image/jpeg"
        ];

        for (const file of selectedFiles) {

            if (!allowedTypes.includes(file.type)) {

                alert("Unsupported file: " + file.name);

                return;
            }

            if (file.size > 5 * 1024 * 1024) {

                alert(file.name + " is larger than 5 MB.");

                return;
            }
        }

        uploadButton.disabled = true;
        uploadButton.textContent = "Uploading documents...";

        if (progressDisplay) {
            progressDisplay.textContent = "Preparing your documents...";
        }

        const uploadedRecords = [];

        try {

            const {
                data: { user },
                error: authError
            } = await supabaseClient.auth.getUser();

            if (authError || !user) {
                throw new Error("Please sign in before uploading.");
            }


            // STEP 1: UPLOAD FILES TO SUPABASE

            for (const file of selectedFiles) {

                if (progressDisplay) {
                    progressDisplay.textContent =
                        "Uploading " + file.name + "...";
                }

                const safeFileName = file.name.replace(
                    /[^a-zA-Z0-9._-]/g,
                    "_"
                );

                const filePath =
                    `${user.id}/${crypto.randomUUID()}-${safeFileName}`;

                const { error: storageError } = await supabaseClient
                    .storage
                    .from(BUCKET_NAME)
                    .upload(filePath, file, {
                        contentType: file.type,
                        upsert: false
                    });

                if (storageError) {
                    throw storageError;
                }


                const {
                    data: insertedDocument,
                    error: databaseError
                } = await supabaseClient
                    .from("documents")
                    .insert({
                        user_id: user.id,
                        file_name: file.name,
                        category,
                        status: "Pending Review",
                        file_path: filePath,
                    })
                    .select()
                    .single();


                if (databaseError) {

                    await supabaseClient
                        .storage
                        .from(BUCKET_NAME)
                        .remove([filePath]);

                    throw databaseError;
                }

                uploadedRecords.push(insertedDocument);
            }


            await loadDocuments();


            // STEP 2: SEND DOCUMENTS FOR AI COMPARISON

            if (progressDisplay) {
                progressDisplay.textContent =
                    "Documents uploaded. Starting AI comparison...";
            }

            const formData = new FormData();

            selectedFiles.forEach(file => {
                formData.append("documents", file, file.name);
            });


            const response = await fetch(`${API_URL}/verify`, {
                method: "POST",
                body: formData
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "AI verification failed."
                );
            }


            // STEP 3: UPDATE DOCUMENT VERIFICATION STATUS

            let newStatus = "Pending Review";

            if (result.overall_status === "Match") {
                newStatus = "Consistent";
            } else if (result.overall_status === "Mismatch") {
                newStatus = "Issue Found";
            }


            for (const record of uploadedRecords) {

                const { error } = await supabaseClient
                    .from("documents")
                    .update({
                        status: newStatus
                    })
                    .eq("id", record.id);

                if (error) {

                    console.error(
                        "Status update error:",
                        error.message
                    );
                }
            }


            // STEP 4: DISPLAY VERIFICATION REPORT

            displayVerificationReport(result);

            await loadDocuments();

            if (progressDisplay) {
                progressDisplay.textContent =
                    "Upload and AI comparison completed!";
            }

            alert(
                "Documents uploaded and AI comparison completed!"
            );

            fileInput.value = "";

            if (fileNameDisplay) {
                fileNameDisplay.textContent = "No files selected";
            }

            showPage("verification");


        } catch (error) {

            console.error(
                "Upload or verification error:",
                error
            );

            if (progressDisplay) {
                progressDisplay.textContent =
                    "Something went wrong: " + error.message;
            }

            alert(
                "Process error: " + error.message +
                "\n\nIf upload succeeded, your documents may still be saved in your vault."
            );

            await loadDocuments();

        } finally {

            uploadButton.disabled = false;

            uploadButton.textContent =
                "Upload & Verify Documents";
        }

    });

}


// ---------- LOGOUT ----------

const logoutButton = document.createElement("button");

logoutButton.id = "logout-btn";
logoutButton.textContent = "Logout";

const sidebar = document.querySelector(".sidebar");

if (sidebar) {
    sidebar.appendChild(logoutButton);
} else {
    document.body.appendChild(logoutButton);
}


logoutButton.addEventListener("click", async () => {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Logout failed: " + error.message);
    }

});


// ---------- AUTH SESSION ----------

supabaseClient.auth.onAuthStateChange((event, session) => {

    if (session) {

        authScreen.style.display = "none";
        logoutButton.style.display = "block";

        if (event === "SIGNED_IN") {
            setTimeout(() => loadDocuments(), 0);
        }

    } else {

        authScreen.style.display = "flex";
        logoutButton.style.display = "none";

        documents = [];

        renderDocuments();
    }

});


// ---------- INITIAL SCREEN ----------

showPage("dashboard");


(async () => {

    const { data: { session }, error } =
        await supabaseClient.auth.getSession();

    if (error) {
        console.error("Session error:", error.message);
    }

    if (session) {

        authScreen.style.display = "none";
        logoutButton.style.display = "block";

        await loadDocuments();

    } else {

        authScreen.style.display = "flex";
        logoutButton.style.display = "none";
    }

})();