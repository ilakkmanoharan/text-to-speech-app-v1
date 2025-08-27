async function loadVoices() {
    const response = await fetch('/voices');
    const voices = await response.json();
    const select = document.getElementById('voiceSelect');
    voices.forEach(voice => {
        const option = document.createElement('option');
        option.value = voice.id;
        option.text = `${voice.name} (${voice.language})`;
        select.appendChild(option);
    });
}
window.onload = loadVoices;

document.getElementById('readButton').addEventListener('click', async () => {
    const text = document.getElementById('textInput').value;
    const voice = document.getElementById('voiceSelect').value;
    if (!text) return alert('Please enter some text.');
    if (text.split(/\s+/).length > 2000) return alert('Text exceeds 2000 words.');
    try {
        const response = await fetch('/synthesize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, voice })
        });
        if (!response.ok) throw new Error('Failed to synthesize.');
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audioPlayer = document.getElementById('audioPlayer');
        audioPlayer.src = audioUrl;
        audioPlayer.style.display = 'block';
        audioPlayer.play();
    } catch (err) {
        alert('Error: ' + err.message);
    }
});
