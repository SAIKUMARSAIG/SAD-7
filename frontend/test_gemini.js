const apiKey = "AIzaSyBwqkZpAvbh3D9_KxL4SJD47S_gFuIA_-E";
const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`;

async function test() {
    try {
        console.log("Testing gemini-2.0-flash-exp...");
        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: "Hello" }] }] })
        });
        const data = await response.json();
        console.log("Status:", response.status);
        if (response.ok) {
            console.log("Success! Response:", data.candidates[0].content.parts[0].text);
        } else {
            console.log("Error:", JSON.stringify(data, null, 2));
        }
    } catch (e) {
        console.error("Error:", e);
    }
}

test();
