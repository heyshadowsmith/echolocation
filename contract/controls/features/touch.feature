Feature: Read a touch on the sound pad

  Scenario Outline: A touch becomes a pulse or an aim once it moves 16 pixels
    When I run "read_gesture" with:
      | gesture   | dx   | dy   |
      | <gesture> | <dx> | <dy> |
    Then the output is "gesture":
      | gesture  |
      | <result> |

    Examples:
      | gesture | dx  | dy  | result  |
      | pending | 5   | -8  | pending |
      | pending | 0   | -15 | pending |
      | pending | 0   | -16 | pulse   |
      | pending | 6   | -40 | pulse   |
      | pending | -40 | 10  | aim     |
      | pending | 0   | 40  | aim     |
      | pending | 20  | -20 | aim     |
      | aim     | 0   | -60 | aim     |
      | pulse   | 0   | 60  | pulse   |

  Scenario: A touch must be a known gesture
    When I run "read_gesture" with:
      | gesture | dx | dy |
      | swipe   | 0  | 0  |
    Then the input is rejected by "enum" of "gesture_name"

  Scenario: A touch needs its move
    When I run "read_gesture" with:
      | gesture |
      | pending |
    Then the input is rejected by "required" of "gesture_request"

  Scenario: A gesture needs a name
    When I check a "gesture" with:
      | gesture |
      |         |
    Then the value is rejected by "required" of "gesture"

  Scenario Outline: A pull aims the other way, full at 70 pixels
    When I run "pull_aim" with:
      | dx   | dy   |
      | <dx> | <dy> |
    Then the output is "aim":
      | x   | y   |
      | <x> | <y> |

    Examples:
      | dx  | dy  | x     | y    |
      | 0   | 35  | 0     | -0.5 |
      | 0   | 140 | 0     | -1   |
      | -70 | 0   | 1     | 0    |
      | 0   | 0   | 0     | 0    |

  Scenario: A pull needs both parts
    When I run "pull_aim" with:
      | dx |
      | 1  |
    Then the input is rejected by "required" of "pull_request"

  Scenario: An aim needs both parts
    When I check an "aim" with:
      | x |
      | 1 |
    Then the value is rejected by "required" of "aim"

  Scenario: No aim needs both parts
    When I check a "no_aim" with:
      | x |
      | 0 |
    Then the value is rejected by "required" of "no_aim"
