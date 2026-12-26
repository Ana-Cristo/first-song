in vec2 pointUV;
in vec3 scattering;
in float isBubble;

out vec4 color;

void main() {
    float r = length(pointUV);

    if (r > 1.) discard;

    if (isBubble > .5) {
        // Corpo transparente
        float body = smoothstep(1., .68, r);

        // Contorno brilhante
        float rim = exp(-pow((r - .76) * 13., 2.));

        // Reflexo superior
        float highlight = exp(
            -(
                pow((pointUV.x + .28) * 8., 2.)
                + pow((pointUV.y + .35) * 8., 2.)
            )
        );

        vec3 result =
            scattering * (
                rim * .9
                + highlight * .65
                + body * .035
            );

        color = vec4(result, 1.);
    } else {
        color = vec4(
            scattering * (1. - S(.17, 1., r * r)),
            0.
        );
    }
}