Feature: Read a touch on the sound pad

  Scenario Outline: A touch becomes a pulse or an aim once it moves far enough
    When I run "read_gesture" with:
      | gesture   | dx   | dy   |
      | <gesture> | <dx> | <dy> |
    Then the output is "gesture":
      | gesture  |
      | <result> |

    Examples:
      | gesture | dx  | dy  | result  |
      | pending | 5   | -8  | pending |
      | pending | 0   | 0   | pending |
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

  Scenario Outline: A pull aims the other way
    When I run "pull_aim" with:
      | dx   | dy   |
      | <dx> | <dy> |
    Then the output is "aim"

    Examples:
      | dx  | dy  |
      | 0   | 35  |
      | 0   | 140 |
      | -70 | 0   |
      | 0   | 0   |
