Feature: Build each cavern as a maze of cells

  Scenario Outline: A maze grows with depth, and has loops from depth 3
    When I run "size_maze" with:
      | depth   |
      | <depth> |
    Then the output is "maze_size":
      | columns   | rows   | loops   |
      | <columns> | <rows> | <loops> |

    Examples:
      | depth | columns | rows | loops |
      | 1     | 4       | 2    | 0     |
      | 2     | 4       | 2    | 0     |
      | 3     | 4       | 3    | 1     |
      | 4     | 5       | 3    | 2     |
      | 5     | 5       | 4    | 3     |
      | 30    | 5       | 4    | 3     |

  Scenario Outline: A maze needs a depth from 1
    When I run "size_maze" with:
      | depth   |
      | <depth> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule    | definition | depth |
      | minimum | depth      | 0     |

  Scenario Outline: A cell off the way to the exit holds a chunk that can be crossed both ways
    When I run "choose_branch" with:
      | depth   | pick   |
      | <depth> | <pick> |
    Then the output is "chunk"

    Examples:
      | depth | pick |
      | 1     | 0    |
      | 1     | 0.99 |
      | 6     | 0.5  |

  Scenario Outline: A branch request that breaks a rule is rejected
    When I run "choose_branch" with:
      | depth   | pick   |
      | <depth> | <pick> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule             | definition | depth | pick |
      | minimum          | depth      | 0     | 0.5  |
      | minimum          | pick       | 1     | -0.1 |
      | exclusiveMaximum | pick       | 1     | 1    |

  Scenario Outline: A maze that winds to the exit and rewards its dead ends is fair
    When I run "check_maze" with:
      | chunks   | route   | rows   | turns   | drops   | cells   | reached   | links   | loops   | planned   | dead_ends   | stones   | storms   | storm_steps   | farthest_steps   | stair_rises   | rung_rises   | holes   |
      | <chunks> | <route> | <rows> | <turns> | <drops> | <cells> | <reached> | <links> | <loops> | <planned> | <dead_ends> | <stones> | <storms> | <storm_steps> | <farthest_steps> | <stair_rises> | <rung_rises> | <holes> |
    Then the output is "maze_fair":
      | route   |
      | <route> |

    Examples:
      | chunks | route | rows | turns | drops | cells | reached | links | loops | planned | dead_ends | stones | storms | storm_steps | farthest_steps | stair_rises | rung_rises   | holes     |
      | 5      | 5     | 2    | 1     | 1     | 8     | 8       | 7     | 0     | 0       | 2         | 1      | 1      | 6           | 6              | [90, -90]   | [90, 40]     | [90]      |
      | 12     | 12    | 4    | 3     | 3     | 20    | 20      | 22    | 3     | 3       | 1         | 0      | 1      | 9           | 9              | []          | [90, 90, 40] | [60, 130] |
