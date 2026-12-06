/* Ambiance sonore et bruitages (Web Audio). */
function amb(){if(AC)return;try{AC=new(window.AudioContext||webkitAudioContext)();const fl=AC.createBiquadFilter(),g=AC.createGain();fl.type='lowpass';fl.frequency.value=220;g.gain.value=.04;[55,55.7,82.4].forEach(f=>{const a=AC.createOscillator();a.type='sawtooth';a.frequency.value=f;a.connect(fl);a.start()});fl.connect(g);g.connect(AC.destination);AC.g=g}catch(e){}}
function sfx(f,d=.15,ty='square'){if(!AC||mute)return;const a=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime;a.type=ty;a.frequency.setValueAtTime(f,n);a.frequency.exponentialRampToValueAtTime(40,n+d);g.gain.setValueAtTime(.12,n);g.gain.exponentialRampToValueAtTime(.001,n+d);a.connect(g);g.connect(AC.destination);a.start();a.stop(n+d)}
const muSync=()=>{const b=$('mu');b.textContent=mute?'🔇':'🔊';b.title=mute?'Son coupé':'Son activé';b.setAttribute('aria-pressed',String(!!mute))};muSync();
$('mu').onclick=()=>{mute=!mute;muSync();if(AC)AC.g.gain.value=mute?0:.04};
