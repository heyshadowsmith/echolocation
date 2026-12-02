Feature: Keep and join the strokes of ink

  Scenario Outline: The cave keeps the newest 5000 strokes
    When I run "keep_strokes" with:
      | count   |
      | <count> |
    Then the output is "kept":
      | count  |
      | <kept> |

    Examples:
      | count | kept |
      | 0     | 0    |
      | 5000  | 5000 |
      | 5001  | 5000 |

  Scenario Outline: One stroke joins hits on one surface 48 pixels apart or nearer
    When I run "join_hits" with:
      | gaps   |
      | <gaps> |
    Then the output is "joins":
      | joined   |
      | <joined> |

    Examples:
      | gaps           | joined              |
      | [0, 48, 48.5]  | [true, true, false] |
      | []             | []                  |
