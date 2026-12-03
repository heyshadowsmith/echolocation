Feature: Check a built chunk

  Scenario Outline: A chunk in reach, with its creatures in place, is fair
    When I run "check_chunk" with:
      | kind   | depth   | index | gaps   | rises   | spans   | hunters   | eyes   | nests   | spiders   | chimes   | stones   | walls   | theme   | stone_floors   | crystals   | grown |
      | <kind> | <depth> | 1     | <gaps> | <rises> | <spans> | <hunters> | <eyes> | <nests> | <spiders> | <chimes> | <stones> | <walls> | <theme> | <stone_floors> | <crystals> | <grown> |
    Then the output is "fair":
      | kind   |
      | <kind> |

    Examples:
      | kind     | depth | gaps       | rises       | spans       | hunters | eyes | nests | spiders | chimes | stones | walls | theme | stone_floors | crystals | grown |
      | run      | 1     | [0]        | [60]        | [300]       | 0       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | pit      | 1     | [130]      | [0]         | [250]       | 0       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | pit      | 1     | [94]       | [60]        | [250]       | 0       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | chasm    | 2     | [212]      | [0]         | [250]       | 0       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | ledge    | 2     | [0, 0]     | [0, 120]    | [200, 250]  | 0       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | shaft    | 3     | [0, 0]     | [0, 270]    | [200, 250]  | 0       | 0    | 0     | 1       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | well     | 3     | [0, 110]   | [0, 270]    | [150, 250]  | 0       | 0    | 0     | 1       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | tower    | 3     | [0, 0]     | [0, 390]    | [200, 250]  | 0       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | crumble  | 2     | [70, 60]   | [0, -30]    | [85, 200]   | 0       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | hunter   | 2     | [0, 0, 0]  | [0, 0, 0]   | [70, 400, 70] | 1     | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | eye      | 3     | [0, 0, 0]  | [0, 0, 0]   | [150, 120, 150] | 0   | 1    | 1     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | gauntlet | 2     | [70, 60]   | [30, -60]   | [90, 250]   | 0       | 0    | 0     | 0       | 1      | 0 | 0 | stone | 1 | 0 | 0 |
      | cache    | 1     | [0]        | [0]         | [400]       | 0       | 0    | 0     | 0       | 0      | 1 | 1 | stone | 1 | 0 | 0 |
      | den      | 3     | [0, 0, 0]  | [0, 0, 0]   | [70, 400, 70] | 1     | 1    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | bridge   | 3     | [70, 60]   | [0, -30]    | [85, 400]   | 1       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | lure     | 3     | [0, 0, 0]  | [0, -90, 90] | [140, 500, 160] | 1   | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | hall     | 1     | [0]        | [0]         | [700]       | 0       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | dark     | 1     | [60, 70]   | [0, 30]     | [90, 250]   | 0       | 0    | 0     | 0       | 0      | 0 | 0 | stone | 1 | 0 | 0 |
      | fork      | 1 | [0]       | [0]        | [720]  | 0 | 1 | 0 | 0 | 0 | 0 | 0 | stone     | 1 | 0 | 0 |
      | detour    | 1 | [0]       | [0]        | [640]  | 0 | 0 | 0 | 0 | 0 | 1 | 0 | stone     | 1 | 0 | 0 |
      | cathedral | 2 | [0, 0, 0] | [0, 80, -80] | [200, 80, 180] | 0 | 0 | 0 | 0 | 0 | 0 | 0 | overgrown | 3 | 0 | 0 |
      | gallery   | 2 | [0]       | [0]        | [900]  | 0 | 0 | 0 | 0 | 0 | 1 | 3 | overgrown | 1 | 0 | 0 |
      | run       | 2 | [0]       | [0]        | [300]  | 0 | 0 | 0 | 0 | 0 | 0 | 0 | overgrown | 0 | 0 | 1 |
      | run       | 3 | [0]       | [0]        | [300]  | 0 | 0 | 0 | 0 | 0 | 0 | 0 | crystal   | 1 | 1 | 0 |

  Scenario: A check needs a gap, a rise and a span for each step
    When I run "check_chunk" with:
      | kind | depth | index | gaps   | rises | spans | hunters | eyes | nests | spiders | chimes | stones | walls | theme | stone_floors | crystals | grown |
      | run  | 1     | 1     | [0, 0] | [0]   | [300] | 0       | 0    | 0     | 0       | 0      | 0      | 0     | stone | 1            | 0        | 0     |
    Then the input is rejected by "one_span_for_each_step" of "check_request"

  Scenario Outline: The themes come in turn with depth
    When I run "theme_of_depth" with:
      | depth   |
      | <depth> |
    Then the output is "cavern_theme":
      | theme   |
      | <theme> |

    Examples:
      | depth | theme     |
      | 1     | stone     |
      | 2     | overgrown |
      | 3     | crystal   |
      | 4     | stone     |
      | 9     | crystal   |

  Scenario: A theme must be a known theme
    When I check a "cavern_theme" with:
      | theme |
      | lava  |
    Then the value is rejected by "enum" of "theme"

  Scenario: The first cavern opens to the right
    When I run "choose_exit" with:
      | depth | pick |
      | 1     | 0.9  |
    Then the output is "exit_way":
      | direction |
      | right     |

  Scenario Outline: Deeper caverns can open up or down
    When I run "choose_exit" with:
      | depth   | pick   |
      | <depth> | <pick> |
    Then the output is "exit_way"

    Examples:
      | depth | pick |
      | 2     | 0    |
      | 2     | 0.5  |
      | 5     | 0.99 |

  Scenario: A way to the exit must be a known way
    When I check an "exit_way" with:
      | direction |
      | sideways  |
    Then the value is rejected by "enum" of "direction"

  Scenario Outline: A way to the exit in reach is fair
    When I run "check_exit" with:
      | direction   | gaps   | rises   | spans   |
      | <direction> | <gaps> | <rises> | <spans> |
    Then the output is "exit_reached":
      | direction   |
      | <direction> |

    Examples:
      | direction | gaps   | rises       | spans      |
      | right     | [130]  | [90]        | [260]      |
      | right     | [0]    | [-40]       | [90]       |
      | up        | [0, 0] | [0, 270]    | [200, 240] |
      | down      | [0, 0] | [0, -330]   | [120, 280] |

  Scenario: A check of the way to the exit needs a gap, a rise and a span for each step
    When I run "check_exit" with:
      | direction | gaps   | rises | spans |
      | right     | [0, 0] | [0]   | [260] |
    Then the input is rejected by "one_span_for_each_step" of "exit_check"
