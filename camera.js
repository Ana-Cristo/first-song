const { sin, cos } = Math;

function clamp(x) {
  return Math.max(0, Math.min(1, x));
}

function ss(a, b, t) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}

function mix(a, b, x) {
  return a + (b - a) * x;
}

function mix3(a, b, x) {
  return [
    mix(a[0], b[0], x),
    mix(a[1], b[1], x),
    mix(a[2], b[2], x)
  ];
}

function add(a, b) {
  return [
    a[0] + b[0],
    a[1] + b[1],
    a[2] + b[2]
  ];
}

function sub(a, b) {
  return [
    a[0] - b[0],
    a[1] - b[1],
    a[2] - b[2]
  ];
}

function scale(a, s) {
  return [
    a[0] * s,
    a[1] * s,
    a[2] * s
  ];
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

function unit(a) {
  const n = Math.sqrt(dot(a, a));

  if (n < 0.000001) {
    return [0, 0, 1];
  }

  return scale(a, 1 / n);
}

function view(from, at, lens, roll = 0) {
  const fw = unit(sub(at, from));

  let referenceUp = [0, 1, 0];
  let right = cross(fw, referenceUp);

  if (dot(right, right) < 0.0001) {
    referenceUp = [0, 0, 1];
    right = cross(fw, referenceUp);
  }

  right = unit(right);

  const up = unit(cross(right, fw));

  const c = cos(roll);
  const s = sin(roll);

  const r = add(
    scale(right, c),
    scale(up, s)
  );

  const u = add(
    scale(up, c),
    scale(right, -s)
  );

  return {
    cam: [...from, lens],
    right: [...r, 0],
    up: [...u, 0],
    fw: [...fw, 0]
  };
}

function blendCamera(a, b, amount) {
  return {
    from: mix3(a.from, b.from, amount),
    at: mix3(a.at, b.at, amount),
    lens: mix(a.lens, b.lens, amount),
    roll: mix(a.roll, b.roll, amount)
  };
}

function shot(from, at, lens, roll = 0) {
  return {
    from,
    at,
    lens,
    roll
  };
}

function scene(w, h, t, k) {
  const T = Math.max(0, Math.min(40, t));

  const data = new Float32Array(48);

  const frame = [
    w,
    h,
    T,
    k === 1 ? 1 : 0
  ];

  let light = [0.2, 0.8, -0.5, 1.0];
  let sky = [0.025, 0.25, 0.39, 1];
  let bg = [0.005, 0.035, 0.075, 1];

  let pose = [0, 0, 0, 0.48];
  let anim = [0.12, 0, 0, T];

  const extra = [0, 0, 0, 0];

  let post = [0, 0, 0, 0];

  const swim = T * 0.85;

  // POSIÇÕES DAS BALEIAS

  const mother = [
    -0.7 + sin(swim * 0.45) * 0.22,
    0.1 + sin(swim * 0.8) * 0.12,
    T * 0.035
  ];

  const calf = [
    1.3 + sin(swim * 0.55 + 1.2) * 0.2,
    0.35 + sin(swim * 0.9 + 1) * 0.13,
    2.8 + T * 0.035
  ];

  const third = [
    3.6 + sin(swim * 0.4 + 2) * 0.3,
    0.7 + sin(swim * 0.7 + 2) * 0.12,
    5.5 + T * 0.035
  ];

  // CENA 1 — ABERTURA

  const opening = shot(
    [7.7, -3.5, 14.8],
    [
      mix(-0.2, 0.2, ss(0, 8, T)),
      mix(0.1, 0.35, ss(0, 8, T)),
      mix(0, 1.2, ss(0, 8, T))
    ],
    mix(1.65, 1.48, ss(0, 8, T)),
    sin(T * 0.25) * 0.008
  );

  // CENA 2 — REVELAÇÃO DO GRUPO

  const reveal = shot(
    [8, -4, 15.5],
    [0.8, 0.35, 2.8],
    1.42
  );

  // CENA 3 — VISÃO DE BAIXO PARA CIMA

  const under = shot(
    [
      0.3 + sin(T * 0.18) * 0.5,
      -8.5,
      2.5 + (T - 19) * 0.12
    ],
    [
      0.7 + sin(T * 0.22) * 0.35,
      0.8,
      3.2 + (T - 19) * 0.12
    ],
    1.38,
    sin(T * 0.18) * 0.012
  );

  // CENA 4 — ACOMPANHAMENTO

  const follow = shot(
    [
      -1.0,
      -7.0,
      -4.0 + (T - 26) * 0.2
    ],
    [
      1.0,
      1.0,
      5.0 + (T - 26) * 0.2
    ],
    1.32,
    sin(T * 0.2) * 0.01
  );

  // CENA 5 — ENCERRAMENTO

  const finalView = shot(
    [
      0.0,
      -5.0 + (T - 33) * 0.25,
      -5.0 + (T - 33) * 0.5
    ],
    [
      1.0,
      0.5,
      6.0 + (T - 33) * 0.5
    ],
    1.25,
    sin(T * 0.16) * 0.008
  );

  // TRANSIÇÕES DE CÂMERA

  let camera = opening;

  camera = blendCamera(
    camera,
    reveal,
    ss(10.5, 14.5, T)
  );

  camera = blendCamera(
    camera,
    under,
    ss(17.5, 23.5, T)
  );

  camera = blendCamera(
    camera,
    follow,
    ss(25.5, 30, T)
  );

  camera = blendCamera(
    camera,
    finalView,
    ss(32.5, 36, T)
  );

  const cameraView = view(
    camera.from,
    camera.at,
    camera.lens,
    camera.roll
  );

  // BALEIA MÃE

  if (k === 0) {
    pose = [
      mother[0],
      mother[1],
      mother[2],
      0.48
    ];

    anim = [
      0.12 + sin(swim) * 0.045,
      sin(swim * 0.7) * 0.04,
      cos(swim) * 0.1,
      T * 1.15
    ];
  }

  // FILHOTE

  if (k === 1) {
    pose = [
      calf[0],
      calf[1],
      calf[2],
      0.31
    ];

    anim = [
      0.14 + sin(swim + 1.5) * 0.05,
      sin(swim * 0.75 + 1) * 0.05,
      cos(swim + 1) * 0.11,
      T * 1.2 + 1
    ];
  }

  // TERCEIRA BALEIA

  if (k === 2) {
    const entrance = ss(12, 18, T);

    pose = [
      mix(7.5, third[0], entrance),
      mix(1.5, third[1], entrance),
      mix(9, third[2], entrance),
      0.43 * entrance
    ];

    anim = [
      0.13 + sin(swim + 2) * 0.05,
      sin(swim * 0.7 + 2) * 0.04,
      cos(swim + 2) * 0.1,
      T * 1.1 + 2
    ];
  }

  // ILUMINAÇÃO

  const underwater = ss(17, 24, T);

  light = [
    mix(0.2, -0.15, underwater),
    mix(0.8, 0.95, underwater),
    mix(-0.5, -0.2, underwater),
    1
  ];

  sky = [
    mix(0.025, 0.12, underwater),
    mix(0.25, 0.42, underwater),
    mix(0.39, 0.58, underwater),
    1
  ];

  bg = [
    mix(0.005, 0.008, underwater),
    mix(0.035, 0.065, underwater),
    mix(0.075, 0.12, underwater),
    1
  ];

// FINALIZAÇÃO
post = [
  1,
  1,
  1 - ss(39, 39.96, T),
  0
];

  // BUFFER DE 48 VALORES

  data.set(frame, 0);

  data.set(cameraView.cam, 4);
  data.set(cameraView.right, 8);
  data.set(cameraView.up, 12);
  data.set(cameraView.fw, 16);

  data.set(light, 20);
  data.set(sky, 24);
  data.set(bg, 28);

  data.set(pose, 32);
  data.set(anim, 36);

  data.set(extra, 40);
  data.set(post, 44);

  return data;
}

export { scene };