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

  Scenario: A stroke count needs its count
    When I run "keep_strokes" with:
      | count |
      |       |
    Then the input is rejected by "required" of "stroke_count"

  Scenario: The kept strokes need a count
    When I check a "kept" with:
      | count |
      |       |
    Then the value is rejected by "required" of "kept"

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

  Scenario: A join request needs its gaps
    When I run "join_hits" with:
      | gaps |
      |      |
    Then the input is rejected by "required" of "hit_gaps"

  Scenario: The joins need a yes or no for each gap
    When I check a "joins" with:
      | joined |
      |        |
    Then the value is rejected by "required" of "joins"
