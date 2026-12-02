Feature: Give each body its size

  Scenario Outline: The wanderer, a hunter and a pebble each have a size
    When I run "size_body" with:
      | body   |
      | <body> |
    Then the output is "body_size"

    Examples:
      | body     |
      | wanderer |
      | hunter   |
      | pebble   |

  Scenario: A body must be a known kind
    When I run "size_body" with:
      | body  |
      | stone |
    Then the input is rejected by "enum" of "body_kind"
