Feature: Names, footing and where a wanderer comes back

  Scenario Outline: A name has 1 to 12 characters
    When I run "check_name" with:
      | name   |
      | <name> |
    Then the output is "named":
      | name   |
      | <name> |

    Examples:
      | name         |
      | A            |
      | Ada Lovelace |

  Scenario Outline: No name, or a name of more than 12 characters, is no name
    When I run "check_name" with:
      | name   |
      | <name> |
    Then the output is "unnamed"

    Examples:
      | name          |
      | ""            |
      | Ada Lovelaces |

  Scenario: A living wanderer on the ground has footing
    When I run "note_footing" with:
      | grounded | alive | crumbles | x   | y   |
      | true     | true  | false    | 120 | 300 |
    Then the output is "footing":
      | x   | y   |
      | 120 | 300 |

  Scenario Outline: A wanderer in the air, a dead wanderer or a wanderer on a crumbling ledge has no footing
    When I run "note_footing" with:
      | grounded   | alive   | crumbles   | x   | y   |
      | <grounded> | <alive> | <crumbles> | 120 | 300 |
    Then the output is "no_footing"

    Examples:
      | grounded | alive | crumbles |
      | false    | true  | false    |
      | true     | false | false    |
      | true     | true  | true     |

  Scenario: A wanderer with footing comes back at its own last footing
    When I run "place_wanderer" with:
      | has_own | own_x | own_y | partners                                                                                                   | exit_x | exit_y | start_x | start_y |
      | true    | 420   | 270   | [{"here": true, "alive": true, "home": false, "has_footing": true, "footing_x": 600, "footing_y": 240}] | 900    | 240    | 80      | 330     |
    Then the output is "at_own_footing":
      | x   | y   |
      | 420 | 270 |

  Scenario: A wanderer alone with footing comes back at its own last footing
    When I run "place_wanderer" with:
      | has_own | own_x | own_y | partners | exit_x | exit_y | start_x | start_y |
      | true    | 420   | 270   | []       | 900    | 240    | 80      | 330     |
    Then the output is "at_own_footing":
      | x   | y   |
      | 420 | 270 |

  Scenario: A wanderer comes back at the last footing of its only partner
    When I run "place_wanderer" with:
      | has_own | own_x | own_y | partners                                                                                                   | exit_x | exit_y | start_x | start_y |
      | false   | 0     | 0     | [{"here": true, "alive": true, "home": false, "has_footing": true, "footing_x": 600, "footing_y": 240}] | 900    | 240    | 80      | 330     |
    Then the output is "beside_partner":
      | x   | y   |
      | 600 | 240 |

  Scenario: A wanderer comes back beside the partner who is nearest to the exit
    When I run "place_wanderer" with:
      | has_own | own_x | own_y | partners                                                                                                                                                                                                                                                                                                         | exit_x | exit_y | start_x | start_y |
      | false   | 0     | 0     | [{"here": true, "alive": true, "home": false, "has_footing": true, "footing_x": 300, "footing_y": 240}, {"here": true, "alive": true, "home": false, "has_footing": true, "footing_x": 700, "footing_y": 240}, {"here": false, "alive": true, "home": false, "has_footing": true, "footing_x": 880, "footing_y": 240}] | 900    | 240    | 80      | 330     |
    Then the output is "beside_partner":
      | x   | y   |
      | 700 | 240 |

  Scenario Outline: A wanderer comes back at the start when no partner can take it in
    When I run "place_wanderer" with:
      | has_own | own_x | own_y | partners                                                                                                                                   | exit_x | exit_y | start_x | start_y |
      | false   | 0     | 0     | [{"here": <here>, "alive": <alive>, "home": <home>, "has_footing": <has_footing>, "footing_x": 600, "footing_y": 240}] | 900    | 240    | 80      | 330     |
    Then the output is "at_start":
      | x  | y   |
      | 80 | 330 |

    Examples:
      | here  | alive | home  | has_footing |
      | false | true  | false | true        |
      | true  | false | false | true        |
      | true  | true  | true  | true        |
      | true  | true  | false | false       |

  Scenario: A wanderer with no partner comes back at the start
    When I run "place_wanderer" with:
      | has_own | own_x | own_y | partners | exit_x | exit_y | start_x | start_y |
      | false   | 0     | 0     | []       | 900    | 240    | 80      | 330     |
    Then the output is "at_start":
      | x  | y   |
      | 80 | 330 |

  Scenario: A room has no more than three partners of a wanderer who comes back
    When I run "place_wanderer" with:
      | has_own | own_x | own_y | partners | exit_x | exit_y | start_x | start_y |
      | false   | 0     | 0     | [{"here": true, "alive": true, "home": false, "has_footing": false, "footing_x": 0, "footing_y": 0}, {"here": true, "alive": true, "home": false, "has_footing": false, "footing_x": 0, "footing_y": 0}, {"here": true, "alive": true, "home": false, "has_footing": false, "footing_x": 0, "footing_y": 0}, {"here": true, "alive": true, "home": false, "has_footing": false, "footing_x": 0, "footing_y": 0}] | 900 | 240 | 80 | 330 |
    Then the input is rejected by "maxItems" of "standings"
