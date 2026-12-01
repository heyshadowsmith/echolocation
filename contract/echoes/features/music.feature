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

  Scenario: A note request needs each value
    When I run "place_note" with:
      | degree |
      | 0      |
    Then the input is rejected by "required" of "note_request"

  Scenario: A note needs its pitch
    When I check a "note" with:
      | semitones |
      |           |
    Then the value is rejected by "required" of "note"

  Scenario Outline: A note waits for the next step of the beat grid
    When I run "snap_to_beat" with:
      | time   |
      | <time> |
    Then the output is "beat":
      | at   |
      | <at> |

    Examples:
      | time | at                  |
      | 0    | 0                   |
      | 0.1  | 0.10416666666666667 |
      | 0.3  | 0.3125              |

  Scenario: A beat request needs a time from 0
    When I run "snap_to_beat" with:
      | time |
      | -1   |
    Then the input is rejected by "minimum" of "seconds"

  Scenario: A beat request needs a time
    When I run "snap_to_beat" with:
      | time |
      |      |
    Then the input is rejected by "required" of "beat_request"

  Scenario: A beat needs its time
    When I check a "beat" with:
      | at |
      |    |
    Then the value is rejected by "required" of "beat"

  Scenario Outline: Each bar plays the next chord of the progression of the mode
    When I run "chord_at" with:
      | bar   | mode_name |
      | <bar> | <mode>    |
    Then the output is "chord":
      | degrees   |
      | <degrees> |

    Examples:
      | bar | mode      | degrees    |
      | 0   | minor     | [0, 2, 4]  |
      | 5   | dorian    | [6, 8, 10] |
      | -1  | phrygian  | [5, 7, 9]  |
      | 2   | lydian    | [5, 7, 9]  |
      | 3   | wholetone | [1, 3, 5]  |

  Scenario: A chord request needs each value
    When I run "chord_at" with:
      | bar |
      | 0   |
    Then the input is rejected by "required" of "chord_request"

  Scenario: A chord needs its steps
    When I check a "chord" with:
      | degrees |
      |         |
    Then the value is rejected by "required" of "chord"

  Scenario Outline: An echo rings the first 8 steps of the grid, in order
    When I run "order_echoes" with:
      | slots   |
      | <slots> |
    Then the output is "echo_order":
      | slots    |
      | <result> |

    Examples:
      | slots                             | result                   |
      | [3, 1, 3, 2]                      | [1, 2, 3]                |
      | [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]    | [0, 1, 2, 3, 4, 5, 6, 7] |
      | []                                | []                       |

  Scenario: An echo request needs its steps
    When I run "order_echoes" with:
      | slots |
      |       |
    Then the input is rejected by "required" of "echo_request"

  Scenario: An echo order needs its steps
    When I check an "echo_order" with:
      | slots |
      |       |
    Then the value is rejected by "required" of "echo_order"
