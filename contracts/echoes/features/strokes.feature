Feature: Keep and join the strokes of ink

  Scenario Outline: The cave keeps the newest strokes
    When I run "keep_strokes" with:
      | count   |
      | <count> |
    Then the output is "kept"

    Examples:
      | count |
      | 0     |
      | 5000  |
      | 5001  |

  Scenario Outline: One stroke joins near hits on one surface
    When I run "join_hits" with:
      | gaps   |
      | <gaps> |
    Then the output is "joins"

    Examples:
      | gaps          |
      | [0, 48, 48.5] |
      | []            |
