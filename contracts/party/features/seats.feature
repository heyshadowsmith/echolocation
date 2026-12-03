Feature: Seats, colors and a room that ends

  Scenario Outline: A guest takes the first free seat
    When I run "seat_guest" with:
      | taken   |
      | <taken> |
    Then the output is "seated":
      | seat   |
      | <seat> |

    Examples:
      | taken     | seat |
      | [0]       | 1    |
      | [0, 1]    | 2    |
      | [0, 1, 3] | 2    |
      | [0, 2, 3] | 1    |

  Scenario: A full room turns a guest away
    When I run "seat_guest" with:
      | taken        |
      | [0, 1, 2, 3] |
    Then the output is "full"

  Scenario: Two players cannot have the same seat
    When I run "seat_guest" with:
      | taken  |
      | [0, 0] |
    Then the input is rejected by "uniqueItems" of "seats"

  Scenario Outline: A room has the seats 0 to 3 only
    When I check a "seated" with:
      | seat   |
      | <seat> |
    Then the value is rejected by "<rule>" of "seat"

    Examples:
      | seat | rule    |
      | -1   | minimum |
      | 4    | maximum |

  Scenario Outline: Each seat has its color
    When I run "paint_player" with:
      | seat   | palette                                      |
      | <seat> | ["#F5F5F5", "#BFE3FF", "#D6C2FF", "#B8F2A0"] |
    Then the output is "painted":
      | color   |
      | <color> |

    Examples:
      | seat | color   |
      | 0    | #F5F5F5 |
      | 3    | #B8F2A0 |

  Scenario: Two seats cannot have the same color
    When I run "paint_player" with:
      | seat | palette                                      |
      | 0    | ["#F5F5F5", "#F5F5F5", "#D6C2FF", "#B8F2A0"] |
    Then the input is rejected by "uniqueItems" of "palette"

  Scenario: Each seat has a color
    When I run "paint_player" with:
      | seat | palette                           |
      | 0    | ["#F5F5F5", "#BFE3FF", "#D6C2FF"] |
    Then the input is rejected by "minItems" of "palette"

  Scenario: A color is a hex code
    When I check a "painted" with:
      | color |
      | white |
    Then the value is rejected by "pattern" of "color"

  Scenario: The room ends for a guest when the host leaves
    When I run "drop_link" with:
      | hosting |
      | false   |
    Then the output is "room_ends"

  Scenario: The others play on when a guest leaves
    When I run "drop_link" with:
      | hosting |
      | true    |
    Then the output is "guest_left"
