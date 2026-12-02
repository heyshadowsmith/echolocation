export const Arguments = {
  outputs: {
    emit_sound: {
      ripple: {
        footstep_is_small: {
          radius: 110,
        },
        landing_scales_with_the_fall: {
          base: 140,
          growth: 190,
        },
        tap_is_tight: {
          radius: 210,
        },
        clap_scales_with_the_charge: {
          base: 210,
          growth: 440,
        },
        pebble_scales_with_the_impact: {
          base: 90,
          growth: 240,
        },
        chime_pulse_is_steady: {
          radius: 360,
        },
        roll_is_a_rumble: {
          radius: 150,
        },
        flap_is_a_flutter: {
          radius: 180,
        },
        cry_is_loud: {
          radius: 480,
        },
        crack_is_a_warning: {
          radius: 160,
        },
      },
    },
    ink_signature: {
      ink: {
        stone_is_crisp_white: {
          color: '#F5F5F5',
        },
        moss_is_muted_sage: {
          color: '#3A5A40',
        },
        hazard_is_crimson: {
          color: '#FF2A4B',
        },
        chime_is_cyan: {
          color: '#00F0FF',
        },
        exit_is_gold: {
          color: '#FFD166',
        },
      },
    },
    strike_chime: {
      resonance: {
        rings_eight_seconds: {
          duration: 8,
        },
      },
    },
  },
} as const
