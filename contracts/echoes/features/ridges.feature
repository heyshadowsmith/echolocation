Feature: Light the ridges and frame the threshold

  Scenario Outline: A clap or a loud sound lights the ridges
    When I run "light_ridges" with:
      | verb   | radius   | current   |
      | <verb> | <radius> | <current> |
    Then the output is "lit"

    Examples:
      | verb   | radius | current |
      | clap   | 210    | 0       |
      | clap   | 650    | 0       |
      | clap   | 870    | 0       |
      | clap   | 210    | 0.75    |
      | cry    | 430    | 0       |
      | pebble | 400    | 0.75    |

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

  Scenario Outline: The glow rises and then fades
    When I run "glow_ridges" with:
      | age   | strength |
      | <age> | 1        |
    Then the output is "ridge_light"

    Examples:
      | age  |
      | -1   |
      | 0    |
      | 0.15 |
      | 0.3  |
      | 4.3  |
      | 8.3  |
      | 9    |

  Scenario Outline: The camera pulls back to the whole cave
    When I run "frame_threshold" with:
      | lingered   | scale | whole | from_x | from_y | to_x | to_y |
      | <lingered> | 1     | 0.25  | 100    | 200    | 2100 | 600  |
    Then the output is "view"

    Examples:
      | lingered |
      | 0        |
      | 1        |
      | 2        |
      | 5        |

  Scenario: A view needs a scale above 0
    When I run "frame_threshold" with:
      | lingered | scale | whole | from_x | from_y | to_x | to_y |
      | 1        | 0     | 0.25  | 0      | 0      | 0    | 0    |
    Then the input is rejected by "exclusiveMinimum" of "scale"
