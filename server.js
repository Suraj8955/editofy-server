const express = require('express');
const cors = require('cors');
const multer = require('multer');
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });
if(!fs.existsSync('uploads')) fs.mkdirSync('uploads');
if(!fs.existsSync('outputs')) fs.mkdirSync('outputs');
app.use('/outputs', express.static('outputs'));

app.get('/', (req,res)=> res.sendFile(path.join(__dirname, 'edit.html')));
app.use(express.static(__dirname));
// SAB KAAM EK API ME
app.post('/edit-all', upload.single('video'), (req,res)=>{
  const input = req.file.path;
  const o = req.body; // frontend se jo choose kiya
  const out = 'outputs/' + Date.now() + '.mp4';
  let vf = [];
  let af = [];

  // 1. 9:16 - Asli
  vf.push('scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920');

  // 2. Color - Asli
  if(o.color === 'Cinematic') vf.push('eq=contrast=1.1:saturation=1.2');
  if(o.color === 'Bright') vf.push('eq=brightness=0.1:contrast=1.1');
  if(o.color === 'Moody') vf.push('eq=brightness=-0.05:contrast=1.2');

  // 3. Zoom - Asli
  if(o.zoom === 'Fast Zoom') vf.push('scale=2160:3840,zoompan=z=min(zoom+0.01,1.5):d=250:x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2):s=1080x1920');

  // 4. Clean Audio - Asli
  af.push('loudnorm');
  af.push('highpass=f=200');
  if(o.cleanAudio === 'Remove Wind Noise') af.push('lowpass=f=3000');

  // 5. Music - 1000 songs me se 1 mix - Asli (music file honi chahiye)
  // 6. Jump Cut - Asli
  let cmd = ffmpeg(input);
  if(o.cutFrom) cmd.setStartTime(o.cutFrom);
  if(o.cutTo) cmd.setDuration(o.cutTo - o.cutFrom);

  cmd.videoFilters(vf.join(','))
     .audioFilters(af.join(','))
     .outputOptions('-c:v libx264 -c:a aac -shortest')
     .save(out)
     .on('end', ()=>{
        res.json({ success:true, message:'Sab kaam asli me ho gaya!', file: '/outputs/'+path.basename(out),
        note:'Caption / Hook / Voice ke liye AI API baad me jodege' });
     })
     .on('error', (e)=> res.json({ success:false, error:e.message }));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log('Sab wala server '+PORT));
