// Frequencies for G Major / C waltz version of Happy Birthday
const NOTE_FREQS = {
    'D4': 293.66, 'E4': 329.63, 'F#4': 369.99, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88, 'C5': 523.25, 'D5': 587.33
};

// Web Audio API Synthesizer Class
class BirthdaySynth {
    constructor() {
        this.audioCtx = null;
        this.tempo = 110; // BPM
        this.isPlaying = false;
        this.isMuted = false;
        this.loopTimer = null;
        this.notes = [
            { note: 'D4', start: 0, duration: 0.7 },
            { note: 'D4', start: 0.75, duration: 0.2 },
            { note: 'E4', start: 1.0, duration: 0.9 },
            { note: 'D4', start: 2.0, duration: 0.9 },
            { note: 'G4', start: 3.0, duration: 0.9 },
            { note: 'F#4', start: 4.0, duration: 1.8 },
            
            { note: 'D4', start: 6.0, duration: 0.7 },
            { note: 'D4', start: 6.75, duration: 0.2 },
            { note: 'E4', start: 7.0, duration: 0.9 },
            { note: 'D4', start: 8.0, duration: 0.9 },
            { note: 'A4', start: 9.0, duration: 0.9 },
            { note: 'G4', start: 10.0, duration: 1.8 },
            
            { note: 'D4', start: 12.0, duration: 0.7 },
            { note: 'D4', start: 12.75, duration: 0.2 },
            { note: 'D5', start: 13.0, duration: 0.9 },
            { note: 'B4', start: 14.0, duration: 0.9 },
            { note: 'G4', start: 15.0, duration: 0.9 },
            { note: 'F#4', start: 16.0, duration: 0.9 },
            { note: 'E4', start: 17.0, duration: 0.9 },
            
            { note: 'C5', start: 18.0, duration: 0.7 },
            { note: 'C5', start: 18.75, duration: 0.2 },
            { note: 'B4', start: 19.0, duration: 0.9 },
            { note: 'G4', start: 20.0, duration: 0.9 },
            { note: 'A4', start: 21.0, duration: 0.9 },
            { note: 'G4', start: 22.0, duration: 1.8 }
        ];
        this.totalDurationBeats = 26;
        this.activeOscillators = [];
    }

    init() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
    }

    playNote(frequency, startTime, duration) {
        if (!this.audioCtx || this.isMuted) return;

        const osc = this.audioCtx.createOscillator();
        const subOsc = this.audioCtx.createOscillator();
        const mainGain = this.audioCtx.createGain();
        const subGain = this.audioCtx.createGain();

        // Chime Music Box Instrument configuration
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(frequency, startTime);

        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(frequency * 3, startTime); // Harmonic overtone

        // Chime Envelope: Instant attack, gentle decay
        mainGain.gain.setValueAtTime(0, startTime);
        mainGain.gain.linearRampToValueAtTime(0.2, startTime + 0.01);
        mainGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        subGain.gain.setValueAtTime(0.05, startTime);
        subGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.4);

        // Connections
        subOsc.connect(subGain);
        subGain.connect(mainGain);
        osc.connect(mainGain);
        mainGain.connect(this.audioCtx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration);
        subOsc.start(startTime);
        subOsc.stop(startTime + duration);

        this.activeOscillators.push(osc, subOsc);
    }

    startLoop() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.scheduleNextLoop();
    }

    scheduleNextLoop() {
        if (!this.isPlaying) return;
        const now = this.audioCtx.currentTime;
        const secondsPerBeat = 60.0 / this.tempo;
        
        // Schedule all notes in the array
        this.notes.forEach(noteInfo => {
            const frequency = NOTE_FREQS[noteInfo.note];
            const noteStart = now + noteInfo.start * secondsPerBeat;
            const noteDuration = noteInfo.duration * secondsPerBeat;
            this.playNote(frequency, noteStart, noteDuration);
        });

        // Set timer to schedule the next loop
        const loopDurationMs = this.totalDurationBeats * secondsPerBeat * 1000;
        this.loopTimer = setTimeout(() => {
            this.scheduleNextLoop();
        }, loopDurationMs);
    }

    stopLoop() {
        this.isPlaying = false;
        if (this.loopTimer) {
            clearTimeout(this.loopTimer);
            this.loopTimer = null;
        }
        this.activeOscillators.forEach(osc => {
            try {
                osc.stop();
            } catch (e) {}
        });
        this.activeOscillators = [];
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        if (this.isMuted) {
            this.stopLoop();
        } else {
            this.init();
            this.startLoop();
        }
        return this.isMuted;
    }

    // Play visual/audio sound effects
    playBlowSound() {
        if (!this.audioCtx || this.isMuted) return;
        const bufferSize = this.audioCtx.sampleRate * 0.3;
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noiseNode = this.audioCtx.createBufferSource();
        noiseNode.buffer = buffer;

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1000, this.audioCtx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(150, this.audioCtx.currentTime + 0.3);
        filter.Q.setValueAtTime(2.0, this.audioCtx.currentTime);

        const gainNode = this.audioCtx.createGain();
        gainNode.gain.setValueAtTime(0.18, this.audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.3);

        noiseNode.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);

        noiseNode.start();
    }

    playPopSound() {
        if (!this.audioCtx || this.isMuted) return;
        const now = this.audioCtx.currentTime;
        const osc = this.audioCtx.createOscillator();
        const gainNode = this.audioCtx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(1400, now + 0.04);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.1);
        
        gainNode.gain.setValueAtTime(0.1, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        
        osc.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);
        
        osc.start(now);
        osc.stop(now + 0.1);
    }

    playSuccessChord() {
        if (!this.audioCtx || this.isMuted) return;
        const now = this.audioCtx.currentTime;
        const chordNotes = [392.00, 493.88, 587.33, 783.99, 987.77]; // G Major / G Maj7 Arpeggio
        chordNotes.forEach((freq, idx) => {
            const delay = idx * 0.1;
            this.playNote(freq, now + delay, 1.8);
        });
    }

    playBellSound() {
        if (!this.audioCtx || this.isMuted) return;
        const now = this.audioCtx.currentTime;
        const frequencies = [523.25, 659.25, 783.99, 1046.50];
        frequencies.forEach((freq, idx) => {
            const delay = idx * 0.08;
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + delay);
            
            gain.gain.setValueAtTime(0, now + delay);
            gain.gain.linearRampToValueAtTime(0.15, now + delay + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 1.8);
            
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            
            osc.start(now + delay);
            osc.stop(now + delay + 2.0);
        });
    }
}

// Global Synthesizer Instance
const synth = new BirthdaySynth();

// Canvas Overlay Particle Engine
const canvas = document.getElementById('canvas-overlay');
const ctx = canvas.getContext('2d');

let particles = [];
let balloons = [];
let bubbles = [];
let popEffects = [];
let activeStage = 'welcome'; // welcome, gift, dashboard

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- Particle Classes ---

// Confetti Particle
class Confetti {
    constructor(x, y, burst = false) {
        this.x = x || Math.random() * canvas.width;
        this.y = y || (burst ? y : -20);
        this.size = Math.random() * 8 + 6;
        this.color = `hsl(${Math.random() * 360}, 90%, 65%)`;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = Math.random() * 0.1 - 0.05;
        this.vx = burst ? (Math.random() * 10 - 5) : (Math.random() * 2 - 1);
        this.vy = burst ? (Math.random() * -12 - 4) : (Math.random() * 2 + 2);
        this.gravity = 0.25;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.rotation += this.rotationSpeed;
        return this.y < canvas.height && this.x > -50 && this.x < canvas.width + 50;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        ctx.restore();
    }
}

// Floating Balloon Particle
class Balloon {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + Math.random() * 300 + 100;
        this.r = Math.random() * 20 + 25;
        this.color = `hsla(${Math.random() * 360}, 85%, 60%, 0.75)`;
        this.speed = Math.random() * 1.5 + 1.2;
        this.sway = Math.random() * Math.PI * 2;
        this.swaySpeed = Math.random() * 0.02 + 0.01;
        this.swayWidth = Math.random() * 25 + 15;
    }

    update() {
        this.y -= this.speed;
        this.sway += this.swaySpeed;
        this.currentX = this.x + Math.sin(this.sway) * this.swayWidth;
        return this.y > -this.r * 3;
    }

    draw() {
        ctx.save();
        ctx.beginPath();
        // Balloon ellipse
        ctx.ellipse(this.currentX, this.y, this.r * 0.85, this.r, 0, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.stroke();

        // Balloon knot triangle
        ctx.beginPath();
        ctx.moveTo(this.currentX, this.y + this.r);
        ctx.lineTo(this.currentX - 6, this.y + this.r + 10);
        ctx.lineTo(this.currentX + 6, this.y + this.r + 10);
        ctx.closePath();
        ctx.fillStyle = this.color;
        ctx.fill();

        // Balloon string
        ctx.beginPath();
        ctx.moveTo(this.currentX, this.y + this.r + 10);
        ctx.bezierCurveTo(
            this.currentX - 10, this.y + this.r + 30,
            this.currentX + 10, this.y + this.r + 60,
            this.currentX, this.y + this.r + 85
        );
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
    }
}

// Interactive Floating Wish Bubble
const WISH_WORDS = ["Joy 🌸", "Love 💖", "Health 🍀", "Success 🌟", "Laughter 😂", "Smiles 😊", "Wishes ✨", "Happiness 🍭", "Peace 🕊️", "Magic 💫"];
class WishBubble {
    constructor() {
        this.word = WISH_WORDS[Math.floor(Math.random() * WISH_WORDS.length)];
        this.x = Math.random() * (canvas.width - 160) + 80;
        this.y = canvas.height + Math.random() * 500 + 50;
        this.r = 60; // radius
        this.speed = Math.random() * 0.8 + 0.5;
        this.sway = Math.random() * Math.PI * 2;
        this.swaySpeed = Math.random() * 0.015 + 0.005;
        this.swayWidth = Math.random() * 30 + 10;
        this.hovered = false;
        this.pulse = 0;
    }

    update() {
        this.y -= this.speed;
        this.sway += this.swaySpeed;
        this.currentX = this.x + Math.sin(this.sway) * this.swayWidth;
        this.pulse += 0.05;
        
        // Respawn bubble when it floats off screen to keep the game alive
        if (this.y < -this.r * 2) {
            this.y = canvas.height + 100;
            this.x = Math.random() * (canvas.width - 160) + 80;
            this.word = WISH_WORDS[Math.floor(Math.random() * WISH_WORDS.length)];
        }
        return true;
    }

    draw() {
        ctx.save();
        // Bubble body with shiny gradient
        const grad = ctx.createRadialGradient(
            this.currentX - this.r/3, this.y - this.r/3, this.r/10,
            this.currentX, this.y, this.r
        );
        
        if (this.hovered) {
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
            grad.addColorStop(0.6, 'rgba(255, 87, 154, 0.25)');
            grad.addColorStop(1, 'rgba(255, 87, 154, 0.7)');
        } else {
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
            grad.addColorStop(0.6, 'rgba(139, 92, 246, 0.15)');
            grad.addColorStop(1, 'rgba(255, 87, 154, 0.4)');
        }

        ctx.beginPath();
        ctx.arc(this.currentX, this.y, this.r + Math.sin(this.pulse) * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        
        // Border highlight
        ctx.strokeStyle = this.hovered ? 'rgba(255, 87, 154, 0.8)' : 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = this.hovered ? 2.5 : 1.5;
        ctx.stroke();

        // Highlight sheen
        ctx.beginPath();
        ctx.arc(this.currentX - this.r/2.5, this.y - this.r/2.5, this.r/4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();

        // Text label
        ctx.font = '600 13px Outfit';
        ctx.fillStyle = this.hovered ? '#fff' : 'rgba(255, 255, 255, 0.9)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // Soft drop shadow for text
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 4;
        ctx.fillText(this.word, this.currentX, this.y);
        ctx.restore();
    }

    checkHit(px, py) {
        const dist = Math.hypot(px - this.currentX, py - this.y);
        return dist <= this.r;
    }
}

// Smoke Particle (from blown candles)
class Smoke {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = Math.random() * 0.8 - 0.4;
        this.vy = Math.random() * -1.5 - 0.5;
        this.size = Math.random() * 5 + 4;
        this.opacity = 0.65;
        this.growth = 0.15;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.size += this.growth;
        this.opacity -= 0.015;
        return this.opacity > 0;
    }

    draw() {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(180, 180, 190, ${this.opacity})`;
        ctx.fill();
        ctx.restore();
    }
}

// Pop Visual Effect (ring of bubbles + expanding text)
class PopEffect {
    constructor(x, y, word) {
        this.x = x;
        this.y = y;
        this.word = word;
        this.life = 1.0; // scales down
        this.maxRadius = 35;
        this.sparks = [];
        // Spawn mini pop droplets
        for(let i=0; i<8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            this.sparks.push({
                vx: Math.cos(angle) * (Math.random() * 3 + 2),
                vy: Math.sin(angle) * (Math.random() * 3 + 2),
                x: x,
                y: y,
                r: Math.random() * 3 + 2
            });
        }
    }

    update() {
        this.life -= 0.035;
        this.sparks.forEach(s => {
            s.x += s.vx;
            s.y += s.vy;
            s.vy += 0.05; // gravity
        });
        return this.life > 0;
    }

    draw() {
        ctx.save();
        // Draw expanding ripple ring
        ctx.beginPath();
        ctx.arc(this.x, this.y, (1 - this.life) * this.maxRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 87, 154, ${this.life})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw sparks
        this.sparks.forEach(s => {
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r * this.life, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 207, 86, ${this.life})`;
            ctx.fill();
        });

        // Draw floating popped text
        ctx.font = 'bold 22px Outfit';
        ctx.fillStyle = `rgba(255, 255, 255, ${this.life})`;
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(255, 87, 154, 0.8)';
        ctx.shadowBlur = 10;
        ctx.fillText(this.word, this.x, this.y - (1 - this.life) * 45);
        ctx.restore();
    }
}

// --- Confetti Burst helper ---
function triggerConfettiBurst(x, y, count = 80) {
    for (let i = 0; i < count; i++) {
        particles.push(new Confetti(x, y, true));
    }
}

// --- Engine Animation Loop ---
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update & draw background balloons in Dashboard phase
    if (activeStage === 'dashboard') {
        // Occasional new balloon spawn
        if (Math.random() < 0.012 && balloons.length < 15) {
            balloons.push(new Balloon());
        }
        balloons = balloons.filter(b => {
            const alive = b.update();
            if (alive) b.draw();
            return alive;
        });

        // Update & draw interactive wish bubbles
        bubbles = bubbles.filter(b => {
            b.update();
            b.draw();
            return true;
        });

        // Draw popping effects
        popEffects = popEffects.filter(e => {
            const alive = e.update();
            if (alive) e.draw();
            return alive;
        });
    }

    // Update & draw falling confetti / smoke
    particles = particles.filter(p => {
        const alive = p.update();
        if (alive) p.draw();
        return alive;
    });

    requestAnimationFrame(animate);
}

// Run canvas engine loop immediately
requestAnimationFrame(animate);

// --- Phase 1: Unlock Gate Event ---
const btnUnlock = document.getElementById('btn-unlock');
const welcomeGate = document.getElementById('welcome-gate');
const giftStage = document.getElementById('gift-stage');
const dashboardStage = document.getElementById('dashboard-stage');

btnUnlock.addEventListener('click', () => {
    // Initialise audio on click (browser compliance)
    synth.init();
    synth.playBellSound();
    synth.startLoop();

    welcomeGate.style.animation = 'fadeInStage 0.5s reverse forwards';
    
    setTimeout(() => {
        welcomeGate.classList.add('hidden');
        welcomeGate.classList.remove('active-stage');
        
        giftStage.classList.remove('inactive-stage');
        giftStage.classList.add('active-stage');
        activeStage = 'gift';
        
        // Spawn ambient greeting confetti falling from the top
        for (let i = 0; i < 40; i++) {
            particles.push(new Confetti());
        }
    }, 500);
});

// --- Phase 2: Gift Unwrapping Event ---
const clickableGift = document.getElementById('clickable-gift');

clickableGift.addEventListener('click', () => {
    // Trigger unwrap animations
    clickableGift.classList.add('open');
    synth.playBellSound();
    
    // Burst confetti from the center of the gift
    const rect = clickableGift.getBoundingClientRect();
    const gx = rect.left + rect.width / 2;
    const gy = rect.top + rect.height / 2;
    
    triggerConfettiBurst(gx, gy, 120);

    // Short delay for visual effect
    setTimeout(() => {
        giftStage.style.animation = 'fadeInStage 0.5s reverse forwards';
        
        setTimeout(() => {
            giftStage.classList.add('hidden');
            giftStage.classList.remove('active-stage');
            
            dashboardStage.classList.remove('inactive-stage');
            dashboardStage.classList.add('active-stage');
            activeStage = 'dashboard';
            
            // Populate bubbles for the game
            for (let i = 0; i < 5; i++) {
                bubbles.push(new WishBubble());
            }
            // Spawn balloons
            for (let i = 0; i < 6; i++) {
                balloons.push(new Balloon());
            }
        }, 500);
    }, 800);
});

// --- Audio Mute Control ---
const btnMusic = document.getElementById('btn-music');
const musicOnIcon = document.getElementById('music-on-icon');
const musicOffIcon = document.getElementById('music-off-icon');

btnMusic.addEventListener('click', () => {
    const isMuted = synth.toggleMute();
    if (isMuted) {
        musicOnIcon.classList.add('hidden');
        musicOffIcon.classList.remove('hidden');
    } else {
        musicOnIcon.classList.remove('hidden');
        musicOffIcon.classList.add('hidden');
    }
});

// --- Flipping Wishing Cards ---
document.querySelectorAll('.flip-card').forEach(card => {
    card.addEventListener('click', () => {
        card.classList.toggle('flipped');
    });
});

// --- Interactive Cake Candle Blowing Game ---
const candles = document.querySelectorAll('.candle');
const countDisplay = document.getElementById('candles-count');
const cakeStatus = document.getElementById('cake-status');
const cakeSuccess = document.getElementById('cake-success');
let candlesLeft = candles.length;

candles.forEach(candle => {
    candle.addEventListener('click', () => {
        if (!candle.classList.contains('blown-out')) {
            candle.classList.add('blown-out');
            candlesLeft--;
            
            // Play physical whoosh noise
            synth.playBlowSound();
            
            // Spawn smoke rising from the candle tip
            const rect = candle.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top;
            
            // Create smoke particles
            for(let i=0; i<15; i++) {
                setTimeout(() => {
                    particles.push(new Smoke(cx, cy));
                }, i * 40);
            }

            // Update UI count
            countDisplay.textContent = candlesLeft;

            // Check if all are blown out
            if (candlesLeft === 0) {
                setTimeout(() => {
                    cakeStatus.classList.add('hidden');
                    cakeSuccess.classList.remove('hidden');
                    
                    // Celebrate!
                    synth.playSuccessChord();
                    triggerConfettiBurst(cx, cy - 50, 160);
                    
                    // Spawn balloons from the cake area
                    for (let i = 0; i < 8; i++) {
                        balloons.push(new Balloon());
                    }
                }, 400);
            }
        }
    });
});

// --- Interaction Listener for Popping Bubbles ---
canvas.addEventListener('click', (e) => {
    if (activeStage !== 'dashboard') return;
    
    // Check click against each floating bubble
    const clickX = e.clientX;
    const clickY = e.clientY;

    for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        if (b.checkHit(clickX, clickY)) {
            // Pop the bubble!
            synth.playPopSound();
            popEffects.push(new PopEffect(b.currentX, b.y, b.word));
            
            // Respawn it at the bottom with a new word
            b.y = canvas.height + 100;
            b.x = Math.random() * (canvas.width - 160) + 80;
            b.word = WISH_WORDS[Math.floor(Math.random() * WISH_WORDS.length)];
            
            break; // pop only one bubble per click
        }
    }
});

// Track mouse hover movements on Canvas to highlight bubbles
canvas.addEventListener('mousemove', (e) => {
    if (activeStage !== 'dashboard') return;
    const mx = e.clientX;
    const my = e.clientY;

    bubbles.forEach(b => {
        b.hovered = b.checkHit(mx, my);
    });
});
