Feature: Light the ridges and frame the threshold

  Scenario Outline: A clap or a loud sound lights the ridges by its size
    When I run "light_ridges" with:
      | verb   | radius   | current   |
      | <verb> | <radius> | <current> |
    Then the output is "lit":
      | strength   |
      | <strength> |

    Examples:
      | verb  | radius | current | strength |
      | clap  | 210    | 0       | 0.4      |
      | clap  | 650    | 0       | 1        |
      | clap  | 870    | 0       | 1        |
      | clap  | 210    | 0.75    | 0.75     |
      | cry   | 430    | 0       | 0.7      |
      | pebble | 400 | 0.75 | 0.75 |

  Scenario Outline: A quieter sound leaves the ridges as they are
    When I run "light_ridges" with:
      | verb   | radius   | current |
      | <verb> | <radius> | 0.5     |
    Then the output is "unlit":
      | strength |
      | 0.5      |

    Examples:
      | verb  | radius |
      | chime | 360    |
      | tap   | 399    |

  Scenario: A sound must be a known one
    When I run "light_ridges" with:
      | verb  | radius | current |
      | shout | 400    | 0       |
    Then the input is rejected by "enum" of "verb"

  Scenario: A light request needs each value
    When I run "light_ridges" with:
      | verb |
      | clap |
    Then the input is rejected by "required" of "cave_sound"

  Scenario: A lit ridge needs its strength
    When I check a "lit" with:
      | strength |
      |          |
    Then the value is rejected by "required" of "lit"

  Scenario: An unlit ridge needs its strength
    When I check an "unlit" with:
      | strength |
      |          |
    Then the value is rejected by "required" of "unlit"

  Scenario Outline: The glow rises over 0.3 seconds and fades over 8 seconds
    When I run "glow_ridges" with:
      | age   | strength |
      | <age> | 1        |
    Then the output is "ridge_light":
      | light   |
      | <light> |

    Examples:
      | age  | light  |
      | -1   | 0      |
      | 0    | 0      |
      | 0.15 | 0.5    |
      | 0.3  | 1      |
      | 4.3  | 0.25   |
      | 8.3  | 0      |
      | 9    | 0      |

  Scenario: A glow request needs its age and strength
    When I run "glow_ridges" with:
      | age |
      | 1   |
    Then the input is rejected by "required" of "ridge_request"

  Scenario: A ridge light needs its brightness
    When I check a "ridge_light" with:
      | light |
      |       |
    Then the value is rejected by "required" of "ridge_light"

  Scenario Outline: The camera pulls back over 2 seconds to the whole cave
    When I run "frame_threshold" with:
      | lingered   | scale | whole | from_x | from_y | to_x | to_y |
      | <lingered> | 1     | 0.25  | 100    | 200    | 2100 | 600  |
    Then the output is "view":
      | amount   | scale   | x   | y   | thickness   | sparse   |
      | <amount> | <scale> | <x> | <y> | <thickness> | <sparse> |

    Examples:
      | lingered | amount | scale | x    | y   | thickness | sparse |
      | 0        | 0      | 1     | 100  | 200 | 1         | false  |
      | 1        | 0.5    | 0.4   | 1100 | 400 | 2         | true   |
      | 2        | 1      | 0.25  | 2100 | 600 | 3.2       | true   |
      | 5        | 1      | 0.25  | 2100 | 600 | 3.2       | true   |

  Scenario: A view request needs each value
    When I run "frame_threshold" with:
      | lingered |
      | 1        |
    Then the input is rejected by "required" of "view_request"

  Scenario: A view needs a scale above 0
    When I run "frame_threshold" with:
      | lingered | scale | whole | from_x | from_y | to_x | to_y |
      | 1        | 0     | 0.25  | 0      | 0      | 0    | 0    |
    Then the input is rejected by "exclusiveMinimum" of "scale"

  Scenario: A view needs each value
    When I check a "view" with:
      | amount |
      | 1      |
    Then the value is rejected by "required" of "view"
