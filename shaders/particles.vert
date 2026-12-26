out vec2 pointUV;
out vec3 scattering;
out float isBubble;

void main() {
    int i = gl_VertexID;
    int id = gl_InstanceID;

    vec2 uv = vec2(i & 1, i >> 1) * 2. - 1.;

    vec4 a = dice(uint(id + 1));
    vec4 b = dice(uint(id + 33333));

    vec3 p;
    isBubble = 0.;

    // =====================================
    // ESPIRAL DE BOLHAS
    // =====================================

    if (id < 3200) {
        isBubble = 1.;

        float index = float(id);
        float strand = mod(index, 4.);
        float n = floor(index / 4.) / 800.;

        float progress = S(25.5, 27., T)
                       * (1. - S(32., 33.5, T));

        float angle =
            n * TAU * 3.
            + strand * TAU * .25
            + T * 1.15;

        float radius =
            .8 + n * 3.5
            + .12 * sin(angle * 3.);

        // Espiral horizontal, visível pela câmera aérea
        p.x = 1.2 + cos(angle) * radius;
        p.z = 2.8 + sin(angle) * radius;

        // Variação vertical e subida das bolhas
        p.y = .3 + mod(
            a.y * 3. + T * 1.1,
            3.
        );

        p.x += (a.x - .5) * .12;
        p.z += (a.z - .5) * .12;

        // Entrada e saída suaves
        p.y += (1. - progress) * 5.;

    } else {

        // =================================
        // PLÂNCTON ORIGINAL
        // =================================

        p = (a.xyz - .5) * vec3(29., 21., 22.)
            + vec3(1., 0., 5.4);

        p += vec3(
            .046 * T,
            .09 * sin(b.y * TAU + T * .65),
            .22 * cos(a.y + T * .41)
        );

        p.x -= T * .92;
        p.x = fract(p.x / 29. + .5) * 29. - 14.5;
    }

    // =====================================
    // PROJEÇÃO
    // =====================================

    vec4 clip = project(p);
float progress = S(25.5, 27., T)
               * (1. - S(32., 33.5, T));
    float d = length(p - u.cam.xyz);

    float size;

    if (isBubble > .5) {
        size = (.005 + .009 * a.w)
             * u.cam.w / max(d, .01);
    } else {
        size = (.00129 + .00437 * a.w * a.w)
             * u.cam.w / max(d, .01);
    }

    // Reduz o desfoque na visão aérea
    float defocus = T >= 19.
        ? 0.
        : min(.018, .007 * abs(
            1. / max(.1, d) - 1. / u.bg.z
        ));

    float width = max(
        .91 / u.frame.y,
        size + defocus
    );

    clip.xy += uv * width * vec2(1.125, 2.) * clip.w;

    if (isBubble > .5) {
        scattering =
            vec3(.55, .88, 1.)
            * (.35 + .45 * a.w)
            * exp(-.055 * d)
            * progress;
    } else {
        scattering =
            vec3(.41, .85, .946)
            * (.056 + .258 * pow(b.y, 5.))
            * exp(-.099 * d)
            * sq(size / width)
            * S(.14, 1., d)
            * (.68 + .29 * sin(b.x * 33. + T * 1.31));
    }

    gl_Position = clipSpace(clip);
    pointUV = uv;
}