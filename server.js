const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const { exec } = require('child_process');
const axios = require('axios');
const FormData = require('form-data');
const app = express();
app.use(cors());
const upload = multer({ dest: 'uploads/' });

app.post('/edit', upload.single('video'), async (req, res) => {
  try{
    const o = JSON.parse(req.body.options || '{}');
    const input = req.file.path;
    const output = 'uploads/out-' + Date.now() + '.mp4';
    const srtPath = 'uploads/cap-' + Date.now() + '.srt';

    if(o.autoCaption){
      const form = new FormData();
      form.append('file', fs.createReadStream(input));
      form.append('model', 'whisper-1');
      form.append('response_format', 'srt');
      const r = await axios.post('https://api.openai.com/v1/audio/transcriptions', form, {
        headers: { ...form.getHeaders(), Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }
      });
      fs.writeFileSync(srtPath, r.data);
    }

    let vf = 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920';
    if(o.autoCaption && fs.existsSync(srtPath)){
      vf += `,subtitles='${srtPath}':force_style='Fontsize=28,PrimaryColour=&HFFFFFF&,Outline=2,Shadow=1,MarginV=250'`;
    }
    if(o.caption){
      vf += `,drawtext=text='${o.caption}':fontcolor=yellow:fontsize=60:box=1:boxcolor=black@0.6:x=(w-text_w)/2:y=100`;
    }
    if(o.color === 'cinematic') vf += ',eq=contrast=1.15:saturation=1.3';
    if(o.color === 'bright') vf += ',eq=brightness=0.08:contrast=1.1:saturation=1.4';

    exec(`ffmpeg -y -i ${input} -vf "${vf}" -c:v libx264 -c:a aac -map 0:v:0 -map 0:a:0? ${output}`, (err)=>{
      if(err) return res.status(500).json({error: err.message});
      res.download(output);
    });
  }catch(e){ res.status(500).json({error: e.message}); }
});
app.get('/', (req,res)=>res.send('Editofy REAL Server - Auto Caption ON'));
app.listen(process.env.PORT || 10000);
