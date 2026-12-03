Feature: Place notes on the scale, the beat and the chords

  Scenario Outline: A step of a scale gives its pitch
    When I run "place_note" with:
      | degree   | root   | mode_name |
      | <degree> | <root> | <mode>    |
    Then the output is "note":
      | semitones   |
      | <semitones> |

    Examples:
      | degree | root | mode      | semitones |
      | 0      | 0    | minor     | 0         |
      | 5      | 2    | minor     | 14        |
      | -1     | 0    | minor     | -2        |
      | -5     | 0    | minor     | -12       |
      | 9      | 5    | dorian    | 20        |
      | 3      | 4    | phrygian  | 9         |
      | 3      | 0    | lydian    | 6         |
      | 6      | 0    | wholetone | 12        |

  Scenario Outline: A note request that breaks a rule is rejected
    When I run "place_note" with:
      | degree | root   | mode_name |
      | 0      | <root> | <mode>    |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule    | definition | root | mode  |
      | minimum | root       | -1   | minor |
      | maximum | root       | 12   | minor |
      | enum    | mode_name  | 0    | blues |

  Scenario Outline: A note waits for the next step of the beat grid
    When I run "snap_to_beat" with:
      | time   |
      | <time> |
    Then the output is "beat"

    Examples:
      | time |
      | 0    |
      | 0.1  |
      | 0.3  |

  Scenario: A beat request needs a time from 0
    When I run "snap_to_beat" with:
      | time |
      | -1   |
    Then the input is rejected by "minimum" of "seconds"

  Scenario Outline: Each bar plays a triad, and each found echo stone stacks a third on it, up to 4
    When I run "chord_at" with:
      | bar   | mode_name | stones   |
      | <bar> | <mode>    | <stones> |
    Then the output is "chord"

    Examples:
      | bar | mode      | stones |
      | 0   | minor     | 0      |
      | 5   | dorian    | 1      |
      | -1  | phrygian  | 2      |
      | 2   | lydian    | 4      |
      | 3   | wholetone | 9      |

  Scenario Outline: An echo rings the first 8 steps of the grid, in order
    When I run "order_echoes" with:
      | slots   |
      | <slots> |
    Then the output is "echo_order":
      | slots    |
      | <result> |

    Examples:
      | slots                          | result                   |
      | [3, 1, 3, 2]                   | [1, 2, 3]                |
      | [9, 8, 7, 6, 5, 4, 3, 2, 1, 0] | [0, 1, 2, 3, 4, 5, 6, 7] |
      | []                             | []                       |
