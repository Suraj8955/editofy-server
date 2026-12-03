const express = require('express');
const multer = require('multer');
const fetch = require('node-fetch');
const app = express();
const upload = multer();
app.use(require('cors')());
const DEEPGRAM_KEY = "936e3eb6a0e29e4b94ed0f347693a388b2a8a254";

app.post('/caption', upload.single('video'), async (req, res) => {
  try{
    let r = await fetch("https://api.deepgram.com/v1/listen?model=nova-2&language=hi&smart_format=true&utterances=true", {
      method: "POST",
      headers: { "Authorization": "Token " + DEEPGRAM_KEY, "Content-Type": req.file.mimetype },
      body: req.file.buffer
    });
    let d = await r.json();
    let alt = d.results?.channels?.[0]?.alternatives?.[0];
    let words = (alt?.words || []).map(w => ({ word: w.punctuated_word || w.word, start: w.start, end: w.end }));
    res.json({ words: words, text: alt?.transcript || "" });
  }catch(e){ res.json({ words: [] }); }
});
app.listen(3000, ()=> console.log("ON"));
