var canvas = document.getElementById('result') || document.createElement('div');
var textOutput = document.getElementById('console') || document.createElement('div');

function echo(text) {
  if (!textOutput) return;
  textOutput.insertAdjacentHTML("beforeend", text);
}

function echo_clear() {
  if (!textOutput) return;
  textOutput.innerHTML = "";
}

function element(text) { return document.getElementById(text) }

var objects = {};
var object = {};

object.create = async function (id, imgSrc, x, y,program) {
    function create(i,im,xx,yy) {
        return new Promise(resolve => {
            const img = document.createElement("img");

            img.className = "obj";
            img.id = i;

            img.style.left = xx + "px";
            img.style.top = yy + "px";

            canvas.appendChild(img);
            objects[i] = {
                x:xx,
                y:yy,
                width: null,
                height: null,
                angle: 0,
                scaleX: 1,
                scaleY: 1,
                layer: 0,
                type: "img",
                text: "",
                texture: im,
                element: img
            };

            if (!im) {
                resolve();
                return;
            }
            img.src = im;
            img.onload = () => { resolve();};
            img.onerror = () => {
                console.error("ç»åã®èª­ã¿è¾¼ã¿ã¨ã©ã¼:", i, im);

                resolve();
            };
        });
    }

    create(id,imgSrc,x,y).then(() => {
        program(id)
    })
};

object.move = function (id, x, y) {
    const o = objects[id];
    if(!o) return;

    o.x = x;
    o.y = y;

    o.element.style.left = x + "px";
    o.element.style.top = y + "px";
};

object.texture = function (id, src) {
    const o = objects[id];
    if(!o) return;

    o.element.src = src;
};

object.getX = function (id) {
    return objects[id]?.x ?? null;
};

object.getY = function (id) {
    return objects[id]?.y ?? null;
};

object.getScale = function (id) {
    const o = objects[id];
    if (!o) return [null, null];
    const width = o.element.offsetWidth || parseFloat(o.element.style.width) || null;
    const height = o.element.offsetHeight || parseFloat(o.element.style.height) || null;
    return [width, height];
};

function updateTransform(o) {
    o.element.style.transform =
        `rotate(${o.angle}deg) scale(${o.scaleX}, ${o.scaleY})`;
}

object.turn = function (id, angle) {
    const o = objects[id];
    if(!o) return;

    o.angle = angle;
    updateTransform(o);
};

object.layer = function (id, layer) {
    const o = objects[id];
    if(!o) return;

    o.layer = layer;
    o.element.style.zIndex = layer;
};

object.collide = function (id1, id2) {
    const a = objects[id1];
    const b = objects[id2];
    if(!a || !b) return false;

    const r1 = a.element.getBoundingClientRect();
    const r2 = b.element.getBoundingClientRect();

    return !(
        r1.right < r2.left ||
        r1.left > r2.right ||
        r1.bottom < r2.top ||
        r1.top > r2.bottom
    );
};

object.collideName = function (id) {
    for (let key in objects) {
        if (key !== id && object.collide(id, key)) {
            return key;
        }
    }
    return null;
};

object.delete = function (id) {
    const o = objects[id];
    if(!o) return;

    o.element.remove();
    delete objects[id];
};

object.towards = function (id, targetId) {
    const a = objects[id];
    const b = objects[targetId];
    if(!a || !b) return;

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    object.turn(id, angle);
};

object.forward = function (id, speed) {
    const o = objects[id];
    if(!o) return;

    const rad = o.angle * Math.PI / 180;

    const nx = o.x + Math.cos(rad) * speed;
    const ny = o.y + Math.sin(rad) * speed;

    object.move(id, nx, ny);
};

object.scale = function(id, h, w) {
    const o = objects[id];
    if (!o) return;

    o.element.style.width = w + "px";
    o.element.style.height = h + "px";
};

object.textureData = function (id) {
    const o = objects[id];
    if (!o) return null;
    return o.element.src;
};

object.angle = function (id) {
    const o = objects[id];
    if (!o) return 0;
    return o.angle;
};

object.updateType = function (id, newType, initialValue = "", texture = null) {
    const o = objects[id];
    if (!o) return;

    const old = o.element;

    const el = document.createElement(newType);
    el.id = old.id;
    el.className = old.className;

    el.style.position = "absolute";
    el.style.left = old.style.left;
    el.style.top = old.style.top;
    el.style.transform = old.style.transform;
    el.style.zIndex = old.style.zIndex;

    el.style.width = old.style.width;
    el.style.height = old.style.height;

    if (newType === "input" || newType === "textarea") {
        el.value = initialValue;
    } else {
        el.innerHTML = initialValue;
    }

    if (texture) {
        el.style.backgroundImage = `url(${texture})`;
        el.style.backgroundSize = "cover";
    }

    old.replaceWith(el);

    o.element = el;
    o.type = newType;
    o.text = initialValue;
};

object.updateText = function (id, newValue) {
    const o = objects[id];
    if (!o) return;

    const el = o.element;

    if (o.type === "input" || o.type === "textarea") {
        el.value = newValue;
    } else {
        el.style.whiteSpace = "pre-wrap";
        el.innerHTML = newValue;
    }

    o.text = newValue;
};

object.updateLooks = function (id, setting = "", background = null) {
    const o = objects[id];
    if (!o) return;

    const el = o.element;

    if (setting) {
        const temp = document.createElement("div");
        temp.innerHTML = `<div ${setting}></div>`;
        const attrs = temp.firstChild.attributes;

        for (let attr of attrs) {
            el.setAttribute(attr.name, attr.value);
        }
    }

    if (background) {
        el.style.backgroundImage = `url(${background})`;
        el.style.backgroundSize = "cover";
        el.style.backgroundPosition = "center";
    }
};

object.fullscreen = function (id) {
    const e = objects[id].element;
    e.style.left = "0";
    e.style.top = "0";
    e.style.width = "auto";
    e.style.height = "100vh";
    e.style.objectFit = "contain";
};

object.horizontal = (id) => {
    element(id).style.transform = "scaleX(-1)";
}

const animationFrames = {};

object.isMove = function (id) {
    return !!animationFrames[id];
};

object.getWidth = function(objName) {
    let o = objects[objName];
    if (!o) return 0;
    return o.element.offsetWidth || parseFloat(o.element.style.width) || 0;
};

object.getHeight = function(objName) {
    let o = objects[objName];
    if (!o) return 0;
    return o.element.offsetHeight || parseFloat(o.element.style.height) || 0;
};

object.animationMove = async function (id, targetX, targetY, speed = 100) {
    if (animationFrames[id]) {
        cancelAnimationFrame(animationFrames[id].frame);
        animationFrames[id].resolve(false);
        delete animationFrames[id];
    }

    return new Promise(resolve => {
        const o = objects[id];
        if (!o || speed <= 0) return resolve(false);

        const startX = parseFloat(o.element.style.left) || 0;
        const startY = parseFloat(o.element.style.top) || 0;
        const dx = targetX - startX;
        const dy = targetY - startY;
        const distance = Math.hypot(dx, dy);

        if (distance === 0) {
            object.move(id, targetX, targetY);
            return resolve(true);
        }

        const duration = distance / speed * 1000;
        const startTime = performance.now();

        const animation = { frame: null, resolve };
        animationFrames[id] = animation;

        function animate(now) {
            if (animationFrames[id] !== animation) return;

            if (!objects[id]) {
                delete animationFrames[id];
                resolve(false);
                return;
            }

            const progress = Math.min((now - startTime) / duration, 1);

            object.move(
                id,
                startX + dx * progress,
                startY + dy * progress
            );

            if (progress < 1) {
                animation.frame = requestAnimationFrame(animate);
            } else {
                delete animationFrames[id];
                resolve(true);
            }
        }

        animation.frame = requestAnimationFrame(animate);
    });
};

object.rotationStyle = function (id, style) {
    const o = objects[id];
    if (!o) return false;

    o.rotationStyle = style;

    if (style === "left-right") {
        o.element.style.transform = "scaleX(1)";
    } else if (style === "don't rotate") {
        o.element.style.transform = "none";
    }

    return true;
};

object.setDirection = function(id, direction) {
    const o = objects[id];
    if (!o) return false;

    o.direction = Number(direction) < 0 ? -1 : 1;
    o.element.style.transform = `scaleX(${o.direction})`;
    return true;
};

function encode_text(str) { return btoa(new TextEncoder().encode(str).reduce((data, byte) => data + String.fromCharCode(byte), '')); }

function decode_text(base64) {
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

var local = {};

local.save = function (name, value) { localStorage.setItem(name, value); };
local.load = function (name) { return localStorage.getItem(name); };
local.delete = function (name) { localStorage.removeItem(name); };
local.get = function () {
    const result = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      const value = localStorage.getItem(key);
      result.push({ key, value });
    }
    return result;
};

function waitfor(ms) {  return new Promise(resolve => setTimeout(resolve, ms));  }

function loop(callback) {
  async function nextFrame() {
    return new Promise(resolve => {
      requestAnimationFrame(resolve);
    });
  }

  async function run() {
    while (true) {
      await callback();
      await nextFrame();
    }
  }

  run();
}

function after(mainFunc, runningFunc) {
    let running = true;
    function loopFunc() {
        if (!running) return;
        runningFunc();
        requestAnimationFrame(loopFunc);
    }
    loopFunc();
    Promise.resolve(mainFunc()).then(() => {
        running = false;
    });
}

function fadeOut(id, ms = 1000) {
    return new Promise(resolve => {
        const element = document.getElementById(id);
        if (!element) return resolve();

        element.style.opacity = "1";
        element.style.transition = `opacity ${ms}ms linear`;

        requestAnimationFrame(() => {
            element.style.opacity = "0";
        });

        element.addEventListener("transitionend", () => {
            resolve();
        }, { once: true });
    });
}

function fadeIn(id, ms = 1000) {
    return new Promise(resolve => {
        const element = document.getElementById(id);
        if (!element) return resolve();

        element.style.opacity = "0";
        element.style.transition = `opacity ${ms}ms linear`;

        requestAnimationFrame(() => {
            element.style.opacity = "1";
        });

        element.addEventListener("transitionend", () => {
            resolve();
        }, { once: true });
    });
}

canvas.color = function (color) {
    canvas.style.borderColor = color;
    canvas.style.backgroundColor = color;
};

var back = {};
back.color = function (color, color2) {
    document.body.style.backgroundColor = color;
    const element = document.getElementById('window');
    if (element) element.style.borderColor = color;

    textOutput.style.borderColor = color;
    textOutput.style.color = color2;
};

var mouse = { click: false };
var touch = { x: null, y: null };

document.addEventListener("mousedown", () => mouse.click = true);
document.addEventListener("mouseup", () => mouse.click = false);

function updatePointer(x, y) {
    const rect = canvas.getBoundingClientRect();
    touch.x = x - rect.left;
    touch.y = y - rect.top;
}

document.addEventListener("mousemove", e => {
    updatePointer(e.clientX, e.clientY);
});

document.addEventListener("touchstart", e => {
    mouse.click = true;
    const t = e.touches[0];
    if (t) updatePointer(t.clientX, t.clientY);
});

document.addEventListener("touchmove", e => {
    const t = e.touches[0];
    if (t) updatePointer(t.clientX, t.clientY);
});

document.addEventListener("touchend", () => {
    mouse.click = false;
    touch.x = null;
    touch.y = null;
});

document.addEventListener("touchcancel", () => {
    mouse.click = false;
    touch.x = null;
    touch.y = null;
});

document.addEventListener("mouseleave", () => {
    touch.x = null;
    touch.y = null;
});

object.create("touch", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4AWJiYGD4DwAAAP//cGajQwAAAAZJREFUAwABDgEC81VxbAAAAABJRU5ErkJggg==", 0, 0,(objName) => {
    loop(function () {
        object.move(objName, touch.x, touch.y);
    });
});

var sys = { fps: 0 };
var lastTime = performance.now();
var fps = 0;

function loop2(now) {
  const delta = now - lastTime;
  fps = 1000 / delta;
  lastTime = now;

  sys.fps = fps.toFixed(2);

  requestAnimationFrame(loop2);
}
requestAnimationFrame(loop2);

function random(num0,num) { return Math.floor(Math.random() * num) + num0; }

var randomText = {};
randomText.generate = function (length = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};

function include(x, y) {
  if (typeof x === 'string' && typeof y === 'string') {
    return x.includes(y);
  }
  if (Array.isArray(x)) {
    return x.includes(y);
  }
  return false;
}

var device = {};
device.get = function () {
  const ua = navigator.userAgent;

  if (/iPhone|Android.+Mobile/.test(ua)) {
    return "Mobile";
  } else if (/iPad|Android/.test(ua)) {
    return "Android";
  } else {
    return "PC";
  }
};

function play_audio(audio2) {
  const audio = new Audio(audio2);
  audio.play();
}

function import_cdn(url, rel = null) {
    return new Promise((resolve, reject) => {
        let e;

        if (rel || /\.css(\?|#|$)/i.test(url)) {
            e = document.createElement("link");
            e.rel = rel || "stylesheet";
            e.href = url;
        } else {
            e = document.createElement("script");
            e.src = url;
            e.async = true;
        }

        e.onload = resolve;
        e.onerror = () => reject(new Error("èª­ã¿è¾¼ã¿ã«å¤±æãã¾ãã: " + url));

        document.head.appendChild(e);
    });
}

function style(css) {
    const styleElem = document.createElement("style");
    styleElem.textContent = css;
    document.head.appendChild(styleElem);
    return styleElem;
}

function element(id) { return document.getElementById(id) }
function createElement(id) { return document.createElement(id) }

var params = new URLSearchParams(location.search);

const ai = {
    answer: "",
    history: [],

    async chat(API_KEY, SYSTEM_PROMPT, userPrompt) {
        const now = new Date();

        const time = [
            now.getFullYear(),
            now.getMonth() + 1,
            now.getDate(),
            now.getHours(),
            now.getMinutes(),
            now.getSeconds()
        ];

        this.history.push({
            role: "user",
            content: userPrompt
        });

        const messages = [
            {
                role: "system",
                content: `${SYSTEM_PROMPT}

ç¾å¨æå»ã¯${time}ã§ãã
ããªãã¯éå»ã®ä¼è©±ãã§ããã ãç¶­æããªããä¼è©±ãã¦ãã ããã`
            },
            ...this.history
        ];

        const MODEL = "openai/gpt-oss-120b";

        try {
            const res = await fetch(
                "https://api.groq.com/openai/v1/chat/completions",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${API_KEY}`
                    },
                    body: JSON.stringify({
                        model: MODEL,
                        messages: messages
                    })
                }
            );

            if (!res.ok) {
                throw new Error(await res.text());
            }

            const data = await res.json();

            const answer =
                data?.choices?.[0]?.message?.content;

            if (!answer) {
                throw new Error("AIã®è¿ç­ãç©ºã§ã");
            }

            this.history.push({
                role: "assistant",
                content: answer
            });

            this.answer = answer;

            return answer;

        } catch (e) {
            this.history.pop();

            throw new Error("éä¿¡ã¨ã©ã¼: " + e.message);
        }
    }
};

const GAS_URL = "https://script.google.com/macros/s/AKfycbxeKJHvVSKrO8uETY8POmTCInoirT-tVdd8K37FhMLMTcvDLZYcayN_QEGn_yNqkoNsfg/exec";

const gasCloud = {
  async send(value, index, serverId = "default") {
    const response = await fetch(GAS_URL, {
      method: "POST",
      body: JSON.stringify({
        action: "send",
        value: value,
        index: index,
        serverId: serverId
      })
    });
    return await response.json();
  },

  async get(index, serverId = "default") {
    const response = await fetch(
      GAS_URL + "?action=get&index=" + encodeURIComponent(index) +
      "&serverId=" + encodeURIComponent(serverId)
    );
    return (await response.json()).value;
  },

  async getAll(serverId = "default") {
    const response = await fetch(
      GAS_URL + "?serverId=" + encodeURIComponent(serverId)
    );
    return await response.json();
  },

  async delete(index, serverId = "default") {
    const response = await fetch(GAS_URL, {
      method: "POST",
      body: JSON.stringify({
        action: "delete",
        index: index,
        serverId: serverId
      })
    });
    return await response.json();
  },

  async clear(serverId = "default") {
    const response = await fetch(GAS_URL, {
      method: "POST",
      body: JSON.stringify({
        action: "clear",
        serverId: serverId
      })
    });
    return await response.json();
  }
};



function transpile(obj, options = {}) {
  const { parseTranspile = false } = options;

  return Object.entries(obj).map(([key, value]) => {
    if (parseTranspile && typeof value === 'string') {
      const m = value.match(/^transpile\((.*)\)$/);
      if (m) {
        let inner = m[1].trim();

        if (/^-?\d+(\.\d+)?$/.test(inner)) {
          return [key, Number(inner)];
        }

        if (
          (inner.startsWith('"') && inner.endsWith('"')) ||
          (inner.startsWith("'") && inner.endsWith("'"))
        ) {
          return [key, inner.slice(1, -1)];
        }

        if (inner === 'true' || inner === 'false') {
          return [key, inner === 'true'];
        }

        return [key, inner];
      }
    }
    return [key, value];
  });
}

var reco = {
    video: null,
    cameraElement: null,
    direction: "none",
    message: "",
    ready: false,
    busy: false,
    faceModel: null,
    bodyModel: null,
    people: [],
    registered: {},
    tracks: [],
    nextTrackId: 1,
    focalLength: null,
    lastBodyDetection: 0
};

reco.load = async function() {
    if (reco.ready) return;

    await import_cdn("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js");
    await import_cdn("https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3");
    await import_cdn("https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.js");
    await reco.faceModelLoad();

    reco.bodyModel = await cocoSsd.load();

    reco.ready = true;
};

reco.faceModelLoad = async function() {
    const url = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model/";

    await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(url),
        faceapi.nets.faceLandmark68Net.loadFromUri(url),
        faceapi.nets.faceRecognitionNet.loadFromUri(url)
    ]);
};

reco.camera = async function(id) {
    const target = document.getElementById(id);

    if (!target) {
        throw new Error("ã«ã¡ã©è¡¨ç¤ºåãè¦ã¤ããã¾ãã: " + id);
    }

    await reco.load();

    if (reco.video) {
        reco.video.srcObject?.getTracks().forEach(track => track.stop());
    }

    target.style.position = "relative";
    target.style.overflow = "hidden";

    const video = document.createElement("video");

    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;

    video.style.width = "100%";
    video.style.height = "100%";
    video.style.objectFit = "cover";
    video.style.transform = "scaleX(-1)";

    target.appendChild(video);

    reco.video = video;
    reco.cameraElement = target;

    const stream = await navigator.mediaDevices.getUserMedia({
        video: {
            facingMode: "user"
        },
        audio: false
    });

    video.srcObject = stream;

    await video.play();

    reco.detectLoop();

    return true;
};

reco.getFaceAngle = function(landmarks) {
    const points = landmarks.positions;

    const leftEye = points[36];
    const rightEye = points[45];
    const nose = points[30];

    const centerX = (leftEye.x + rightEye.x) / 2;
    const eyeWidth = Math.abs(rightEye.x - leftEye.x);

    if (!eyeWidth) return 0;

    return (nose.x - centerX) / eyeWidth;
};

reco.faceDistance = function(a, b) {
    let sum = 0;

    for (let i = 0; i < a.length; i++) {
        sum += (a[i] - b[i]) ** 2;
    }

    return Math.sqrt(sum);
};

reco.matchFace = function(descriptor) {
    let result = null;
    let minDistance = Infinity;

    for (const name in reco.registered) {
        const person = reco.registered[name];

        for (const sample of person.faces) {
            const distance = reco.faceDistance(
                descriptor,
                sample
            );

            if (distance < minDistance) {
                minDistance = distance;
                result = name;
            }
        }
    }

    if (minDistance > 0.48) return null;

    return result;
};

reco.convertBox = function(box) {
    const video = reco.video;
    const rect = video.getBoundingClientRect();

    const scale = Math.max(
        rect.width / video.videoWidth,
        rect.height / video.videoHeight
    );

    const offsetX =
        (rect.width - video.videoWidth * scale) / 2;

    const offsetY =
        (rect.height - video.videoHeight * scale) / 2;

    return {
        x: rect.left + box.x * scale + offsetX,
        y: rect.top + box.y * scale + offsetY,
        width: box.width * scale,
        height: box.height * scale
    };
};

reco.detectLoop = async function() {
    if (!reco.video || !reco.ready) return;

    if (reco.busy) {
        requestAnimationFrame(reco.detectLoop);
        return;
    }

    reco.busy = true;

    try {
        const video = reco.video;

        const faces = await faceapi
            .detectAllFaces(
                video,
                new faceapi.TinyFaceDetectorOptions({
                    inputSize: 320,
                    scoreThreshold: 0.5
                })
            )
            .withFaceLandmarks()
            .withFaceDescriptors();

        if (performance.now() - reco.lastBodyDetection > 150) {
            const bodies = await reco.bodyModel.detect(video);

            reco.lastBodyDetection = performance.now();

            const people = [];

            for (const body of bodies) {
                if (body.class !== "person" || body.score < 0.5) {
                    continue;
                }

                const [x, y, width, height] = body.bbox;

                const centerX = x + width / 2;
                const centerY = y + height / 2;

                let face = null;

                for (const f of faces) {
                    const b = f.detection.box;

                    const fx = b.x + b.width / 2;
                    const fy = b.y + b.height / 2;

                    if (
                        fx >= x &&
                        fx <= x + width &&
                        fy >= y &&
                        fy <= y + height
                    ) {
                        face = f;
                        break;
                    }
                }

                let name = null;

                if (face) {
                    name = reco.matchFace(
                        face.descriptor
                    );
                }

                people.push({
                    x,
                    y,
                    width,
                    height,
                    centerX,
                    centerY,
                    face,
                    name,
                    score: body.score
                });
            }

            reco.people = reco.updateTracks(people);
        }
    } catch (e) {
        console.error("reco error:", e);
    }

    reco.busy = false;

    requestAnimationFrame(reco.detectLoop);
};

reco.updateTracks = function(people) {
    const now = performance.now();

    for (const person of people) {
        let nearest = null;
        let minDistance = Infinity;

        for (const track of reco.tracks) {
            if (track.used) continue;

            const distance = Math.hypot(
                person.centerX - track.centerX,
                person.centerY - track.centerY
            );

            if (distance < minDistance) {
                minDistance = distance;
                nearest = track;
            }
        }

        if (nearest && minDistance < 100) {
            nearest.centerX = person.centerX;
            nearest.centerY = person.centerY;
            nearest.x = person.x;
            nearest.y = person.y;
            nearest.width = person.width;
            nearest.height = person.height;

            if (person.name) {
                nearest.name = person.name;
                nearest.lastFaceTime = now;
            }

            nearest.used = true;
            nearest.lastSeen = now;

            person.trackId = nearest.id;

            if (
                !person.name &&
                now - nearest.lastFaceTime < 1800
            ) {
                person.name = nearest.name;
            }
        } else {
            const track = {
                id: reco.nextTrackId++,
                centerX: person.centerX,
                centerY: person.centerY,
                x: person.x,
                y: person.y,
                width: person.width,
                height: person.height,
                name: person.name,
                lastFaceTime: now,
                lastSeen: now,
                used: true
            };

            reco.tracks.push(track);
            person.trackId = track.id;
        }
    }

    for (const track of reco.tracks) {
        track.used = false;
    }

    reco.tracks = reco.tracks.filter(
        track => now - track.lastSeen < 1800
    );

    return people;
};

reco.register = async function(name) {
    if (!reco.ready) {
        throw new Error("åã«reco.camera()ãå®è¡ãã¦ãã ãã");
    }

    if (!name) {
        throw new Error("äººç©åãæå®ãã¦ãã ãã");
    }

    const directions = [
        { name: "front", text: "æ­£é¢ãåãã¦ãã ãã" },
        { name: "right", text: "å³ãåãã¦ãã ãã" },
        { name: "left", text: "å·¦ãåãã¦ãã ãã" }
    ];

    const registered = {
        faces: [],
        directions: {}
    };

    reco.registered[name] = registered;

    const prompt = document.createElement("div");

    prompt.style.position = "absolute";
    prompt.style.left = "0";
    prompt.style.top = "0";
    prompt.style.width = "100%";
    prompt.style.padding = "12px";
    prompt.style.background = "rgba(0,0,0,0.7)";
    prompt.style.color = "white";
    prompt.style.textAlign = "center";
    prompt.style.zIndex = "9999";

    reco.cameraElement.appendChild(prompt);

    try {
        for (const direction of directions) {
            reco.direction = direction.name;
            prompt.textContent = direction.text;

            let count = 0;
            let previousDescriptor = null;

            while (count < 3) {
                await new Promise(resolve =>
                    setTimeout(resolve, 200)
                );

                const result = await faceapi
                    .detectSingleFace(
                        reco.video,
                        new faceapi.TinyFaceDetectorOptions()
                    )
                    .withFaceLandmarks()
                    .withFaceDescriptor();

                if (!result) continue;

                const angle = reco.getFaceAngle(
                    result.landmarks
                );

                let correct = false;

                if (direction.name === "front") {
                    correct = Math.abs(angle) < 0.12;
                }

                if (direction.name === "right") {
                    correct = angle > 0.18;
                }

                if (direction.name === "left") {
                    correct = angle < -0.18;
                }

                if (!correct) continue;

                const descriptor = Array.from(
                    result.descriptor
                );

                if (previousDescriptor) {
                    const difference = reco.faceDistance(
                        descriptor,
                        previousDescriptor
                    );

                    if (difference > 0.2) continue;
                }

                registered.faces.push(descriptor);

                previousDescriptor = descriptor;
                count++;

                prompt.textContent =
                    direction.text + " (" + count + "/3)";
            }

            registered.directions[direction.name] = true;
        }

        reco.direction = "complete";
        prompt.textContent = "ç»é²å®äº: " + name;

        await new Promise(resolve =>
            setTimeout(resolve, 1000)
        );

        return true;

    } catch (e) {
        delete reco.registered[name];
        throw e;

    } finally {
        prompt.remove();

        if (reco.direction !== "complete") {
            reco.direction = "none";
        }
    }
};

reco.calibrate = function(distance) {
    if (!reco.people.length) {
        throw new Error("äººç©ãæ¤åºããã¦ãã¾ãã");
    }

    if (distance <= 0) {
        throw new Error("è·é¢ã¯0ããå¤§ãããã¦ãã ãã");
    }

    let person = reco.people[0];

    for (const p of reco.people) {
        if (p.height > person.height) {
            person = p;
        }
    }

    reco.focalLength = person.height * distance;

    return reco.focalLength;
};

reco.getPosition = function(objName, humanName) {
    const obj = objects[objName];

    if (!obj) return null;

    const person = reco.people.find(
        p => p.name === humanName
    );

    if (!person) return null;

    const box = reco.convertBox({
        x: person.x,
        y: person.y,
        width: person.width,
        height: person.height
    });

    const canvasRect = canvas.getBoundingClientRect();

    const x = box.x - canvasRect.left;
    const y = box.y - canvasRect.top;

    object.scale(
        objName,
        box.height,
        box.width
    );

    object.move(
        objName,
        x,
        y
    );

    let distance = null;

    if (reco.focalLength) {
        distance = reco.focalLength / person.height;
    }

    return {
        name: humanName,
        trackId: person.trackId,

        x: x,
        y: y,

        width: box.width,
        height: box.height,

        centerX: x + box.width / 2,
        centerY: y + box.height / 2,

        distance: distance,

        direction: person.face
            ? reco.getFaceAngle(person.face.landmarks)
            : null
    };
};

reco.delete = function(name) {
    delete reco.registered[name];
};

reco.stop = function() {
    if (reco.video?.srcObject) {
        reco.video.srcObject
            .getTracks()
            .forEach(track => track.stop());
    }

    reco.video = null;
    reco.people = [];
    reco.tracks = [];
};

var camera = {};
var cameraStreams = {};

camera.create = async function(id, cameraId = id, direction = "user") {

    let cam = cameraStreams[cameraId];

    try {
        if (!cam) {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: direction
                },
                audio: false
            });

            const video = document.createElement("video");

            video.autoplay = true;
            video.muted = true;
            video.playsInline = true;
            video.srcObject = stream;

            await video.play();

            cam = {
                stream: stream,
                video: video
            };

            cameraStreams[cameraId] = cam;
        }

        return true;

    } catch (e) {
        if (e.name === "NotAllowedError") {
            echo("ã«ã¡ã©ã¸ã®ã¢ã¯ã»ã¹ãæå¦ããã¾ããã");
        } else if (e.name === "NotFoundError") {
            echo("ã«ã¡ã©ãè¦ã¤ããã¾ããã");
        } else {
            echo("ã«ã¡ã©ã¨ã©ã¼: " + e.message);
        }

        return false;
    }
};

camera.getImg = function(cameraId) {

    const cam = cameraStreams[cameraId];

    if (!cam || !cam.video.videoWidth) {
        return null;
    }

    const video = cam.video;

    const c = document.createElement("canvas");

    c.width = video.videoWidth;
    c.height = video.videoHeight;

    const ctx = c.getContext("2d");

    ctx.drawImage(
        video,
        0,
        0,
        c.width,
        c.height
    );

    return c.toDataURL("image/jpeg", 0.8);
};

camera.getColor = function(cameraId,x,y) {
    let video = cameraStreams[cameraId].video;

    let c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;

    let ctx = c.getContext("2d");
    ctx.drawImage(video,x,y,1,1,0,0,1,1);

    let data = ctx.getImageData(0,0,1,1).data;

    return "#" +
        data[0].toString(16).padStart(2,"0") +
        data[1].toString(16).padStart(2,"0") +
        data[2].toString(16).padStart(2,"0");
};

object.getCenterX = (width,width2) => {
    return (width-width2)/2;
}
object.getCenterY = (height,height2) => {
    return (height-height2)/2;
}

style(`
#${canvas.id} {
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;

    overflow: hidden;

    touch-action: none;
    overscroll-behavior: none;

    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
}

#${canvas.id} {
    position: fixed;
    left: 0;
    top: 0;
}

#${canvas.id},#${textOutput.id} {
    position:relative;
    border: none;
    overflow:hidden;
    font-family: 'Share Tech Mono', monospace;
    letter-spacing:0.01em;
    text-indent: 0.01em;
}

#${canvas.id} {
  width:95vw;
  height:90vh;
  touch-action: none;
  display:block
}
.obj {
    position:absolute;
    transform-origin:center center;
}`);
