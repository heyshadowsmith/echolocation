Feature: Give each body its size

  Scenario Outline: The wanderer, a hunter and a pebble each have the size of their kind
    When I run "size_body" with:
      | body   |
      | <body> |
    Then the output is "body_size":
      | w   | h   |
      | <w> | <h> |

    Examples:
      | body     | w  | h  |
      | wanderer | 18 | 30 |
      | hunter   | 34 | 40 |
      | pebble   | 6  | 6  |

  Scenario: A body must be a known kind
    When I run "size_body" with:
      | body  |
      | stone |
    Then the input is rejected by "enum" of "body_kind"
