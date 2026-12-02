
const API_BASE = "http://127.0.0.1:8000";

const params = new URLSearchParams(window.location.search);

const websiteName =
    sessionStorage.getItem("searchedName") ||
    params.get("name") || "";

let latestVerifiedURL = "";
let latestWebsiteName = "";

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) {
        el.textContent =
            value === null || value === undefined || value === ""
                ? "Not available"
                : String(value);
    }
}

function normalizeURL(value) {
    const input = value.trim();
    const url = new URL(
        /^https?:\/\//i.test(input) ? input : "https://" + input
    );

    if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Only HTTP and HTTPS URLs are supported.");
    }

    return url.href;
}

setText("searchedName", websiteName || "No website searched");
setText("recordName", websiteName || "Not available");


/* SEARCH WEBSITES */

async function loadSearchResults() {
    const status = document.getElementById("searchStatus");
    const container = document.getElementById("websiteResults");

    if (!websiteName) {
        status.textContent = "Please search from Home Page first.";
        return;
    }

    status.textContent = "Searching websites...";

    try {
        const response = await fetch(
            `${API_BASE}/api/search?q=${encodeURIComponent(websiteName)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Search failed");
        }

        container.replaceChildren();

        const results = Array.isArray(data.results) ? data.results : [];

        if (!results.length) {
            status.textContent = "No websites found.";
            return;
        }

        status.textContent =
            `${data.total_results ?? results.length} results found.`;

        results.forEach(site => {
            const card = document.createElement("div");
            card.className = "website-result";

            const title = document.createElement("h3");
            title.textContent = site.title || "Website";

            const description = document.createElement("p");
            description.textContent = site.description || "";

            const link = document.createElement("a");
            let safeURL = "";

            try {
                safeURL = normalizeURL(site.url);
                link.href = safeURL;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.textContent = site.url;
            } catch {
                link.textContent = site.url || "Invalid URL";
            }

            const button = document.createElement("button");
            button.className = "select-website";
            button.textContent = "Select Website";

            button.addEventListener("click", () => {
                if (!safeURL) {
                    alert("Invalid website URL.");
                    return;
                }

                document.getElementById("websiteURL").value = safeURL;

                sessionStorage.setItem("selectedWebsite", safeURL);
                sessionStorage.setItem(
                    "selectedWebsiteName",
                    site.title || websiteName
                );
            });

            card.append(title, description, link, button);
            container.appendChild(card);
        });

    } catch (error) {
        status.textContent = "Search error: " + error.message;
    }
}


/* VERIFY WEBSITE */

document.getElementById("verifyForm").addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        const input = document.getElementById("websiteURL").value;
        const status = document.getElementById("verifyStatus");
        const button = document.getElementById("verifyButton");

        let url;

        try {
            url = normalizeURL(input);
        } catch (error) {
            status.textContent = error.message;
            return;
        }

        button.disabled = true;
        button.textContent = "Verifying...";
        status.textContent = "Checking website...";

        try {
            const response = await fetch(`${API_BASE}/api/verify`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ url: url })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Verification failed");
            }

            latestVerifiedURL = data.url || url;

            latestWebsiteName =
                sessionStorage.getItem("selectedWebsiteName") ||
                websiteName ||
                data.domain ||
                "";

            sessionStorage.setItem(
                "verifiedWebsiteURL",
                latestVerifiedURL
            );

            sessionStorage.setItem(
                "verifiedWebsiteName",
                latestWebsiteName
            );

            displayVerification(data);

            status.textContent = "Verification completed.";

        } catch (error) {
            status.textContent = "Verification failed: " + error.message;
            setText("verificationStatus", "Verification failed");
            setText("securityStatus", "Unable to complete verification");
        } finally {
            button.disabled = false;
            button.textContent = "Verify Now";
        }
    }
);


/* DISPLAY VERIFICATION DATA */

function displayVerification(data) {

    const riskNumber = Number(data.risk_score);

    const validRisk =
        Number.isFinite(riskNumber) &&
        riskNumber >= 0 &&
        riskNumber <= 100;

    const risk = validRisk ? riskNumber : null;
    const trust = validRisk ? 100 - risk : null;

    setText("recordName", latestWebsiteName || data.domain);
    setText("searchedName", latestWebsiteName || data.domain);
    setText("recordURL", data.url);
    setText("domainInfo", data.domain);
    setText("httpStatus", data.http_status);
    setText("verificationStatus", data.website_status);

    setText(
        "httpsStatus",
        data.https_enabled === true ? "Enabled" :
            data.https_enabled === false ? "Not enabled" : "Unknown"
    );

    setText(
        "sslStatus",
        data.ssl_validated === true ? "Certificate validation passed" :
            data.ssl_validated === false ? "Validation failed" : "Unknown"
    );

    setText(
        "sslRecord",
        data.ssl_validated === true ? "Validated" : "Not validated"
    );

    setText("trustScore", trust === null ? "--" : trust + "%");
    setText("riskScore", risk === null ? "--" : risk + "%");

    setText(
        "riskLevel",
        "Risk Level: " + (data.risk_level || "Unknown")
    );

    setText(
        "technicalRiskText",
        risk === null ? "Unavailable" : risk + "%"
    );

    setText(
        "protectionText",
        trust === null ? "Unavailable" : trust + "%"
    );

    document.getElementById("technicalRiskBar").style.width =
        risk === null ? "0%" : risk + "%";

    document.getElementById("protectionBar").style.width =
        trust === null ? "0%" : trust + "%";

    setText("donutTrust", trust === null ? "--" : trust + "%");
    setText("legendTrust", trust === null ? "--" : trust + "%");
    setText("legendRisk", risk === null ? "--" : risk + "%");

    if (trust !== null) {
        document.getElementById("trustDonut").style.background =
            `conic-gradient(#159b69 0% ${trust}%, #e45b5b ${trust}% 100%)`;
    }

    setText(
        "securityStatus",
        data.security_status || data.website_status || data.error
    );

    displayDomain(data.domain_registration || {});
    displayThreatAPIs(data);
    displaySecurityHeaders(data.security_headers || {});
    displaySecurityGraph(data);
    displayRiskReasons(data);

    setText(
        "reportMessage",
        data.message ||
        "Preliminary technical check only. This does not prove website authenticity."
    );
}


/* DOMAIN REGISTRATION */

function displayDomain(domain) {

    setText(
        "domainRegistration",
        domain.available === true ? "Registration data received" :
            domain.available === false ? "Registration data unavailable" :
                "Not available"
    );

    setText("registrar", domain.registrar);
    setText("domainAge", domain.domain_age);
    setText(
        "creationDate",
        domain.creation_date || domain.created
    );

    setText(
        "expirationDate",
        domain.expiration_date || domain.expires
    );

    const nameservers = domain.nameservers;

    setText(
        "nameservers",
        Array.isArray(nameservers)
            ? nameservers.join(", ")
            : nameservers
    );
}


/* VIRUSTOTAL AND GOOGLE SAFE BROWSING */

function displayThreatAPIs(data) {

    const vt = data.virustotal || {};
    const google = data.google_safe_browsing || {};

    setText(
        "virusTotalStatus",
        vt.available === true
            ? "Data received from VirusTotal"
            : vt.message || "Result unavailable"
    );

    const vtDetails = [
        vt.malicious !== undefined
            ? "Malicious: " + vt.malicious : "",
        vt.suspicious !== undefined
            ? "Suspicious: " + vt.suspicious : "",
        vt.harmless !== undefined
            ? "Harmless: " + vt.harmless : ""
    ].filter(Boolean).join(" | ");

    setText("virusTotalDetails", vtDetails);

    setText(
        "googleSafeStatus",
        google.available === true
            ? (google.unsafe === true
                ? "Threat detected"
                : "No matching threat found")
            : google.message || "Result unavailable"
    );

    setText(
        "googleSafeDetails",
        Array.isArray(google.threat_types)
            ? google.threat_types.join(", ")
            : google.threat_types
    );

    setText(
        "reputationStatus",
        data.website_reputation || vt.reputation
    );

    setText(
        "malwareStatus",
        data.malware_detection ||
        (vt.available === true
            ? vt.malicious + " malicious detections"
            : "Unavailable")
    );

    setText(
        "phishingStatus",
        data.phishing_detection ||
        (google.available === true
            ? (google.unsafe ? "Threat detected" : "No matching threat found")
            : "Unavailable")
    );

    setText(
        "phishingRiskText",
        data.phishing_detection || "Unavailable"
    );

    setText(
        "suspiciousActivity",
        vt.suspicious !== undefined
            ? vt.suspicious + " suspicious detections"
            : "Unavailable"
    );
}


/* SECURITY HEADERS */

function displaySecurityHeaders(headers) {

    const container = document.getElementById("securityHeaders");
    container.replaceChildren();

    const names = Object.keys(headers);

    if (!names.length) {
        container.textContent = "Security headers unavailable.";
        return;
    }

    names.forEach(name => {

        const row = document.createElement("div");
        row.className = "record-row";

        const label = document.createElement("span");
        label.textContent = name;

        const value = document.createElement("span");
        value.textContent =
            headers[name] === true ? "Present" :
                headers[name] === false ? "Missing" :
                    "Unknown";

        row.append(label, value);
        container.appendChild(row);
    });
}


/* SECURITY GRAPH */

function displaySecurityGraph(data) {

    const container = document.getElementById("securityGraph");
    container.replaceChildren();

    const headers = data.security_headers || {};

    const checks = [
        {
            name: "HTTPS",
            passed: data.https_enabled === true
        },
        ...Object.entries(headers).map(([name, value]) => ({
            name: name,
            passed: value === true
        }))
    ];

    if (!checks.length) {
        container.textContent = "Security check data unavailable.";
        return;
    }

    checks.forEach(check => {

        const item = document.createElement("div");
        item.className = "bar-item";

        const title = document.createElement("div");
        title.className = "bar-title";

        const name = document.createElement("span");
        name.textContent = check.name;

        const value = document.createElement("span");
        value.textContent = check.passed ? "Present" : "Missing";

        title.append(name, value);

        const bar = document.createElement("div");
        bar.className = "bar";

        const fill = document.createElement("div");
        fill.className = "bar-fill";
        fill.style.width = check.passed ? "100%" : "0%";

        bar.appendChild(fill);
        item.append(title, bar);
        container.appendChild(item);
    });
}


/* RISK REASONS */

function displayRiskReasons(data) {

    const container = document.getElementById("riskReasons");
    container.replaceChildren();

    const reasons = data.risk_reasons;

    if (!Array.isArray(reasons) || !reasons.length) {
        container.textContent = "No risk reasons returned by backend.";
        return;
    }

    reasons.forEach(reason => {
        const p = document.createElement("p");
        p.textContent = "• " + reason;
        container.appendChild(p);
    });
}


/* DISCOVER MORE */

function openReport() {

    if (!latestVerifiedURL) {
        alert("Please verify a website first.");
        document.getElementById("websiteURL").focus();
        return;
    }

    const url = encodeURIComponent(latestVerifiedURL);
    const name = encodeURIComponent(latestWebsiteName);

    window.location.href =
        "verify.html?url=" + url + "&name=" + name;
}


/* START SEARCH */

loadSearchResults();

