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
      | grounded | alive | x   | y   |
      | true     | true  | 120 | 300 |
    Then the output is "footing":
      | x   | y   |
      | 120 | 300 |

  Scenario Outline: A wanderer in the air, or a dead wanderer, has no footing
    When I run "note_footing" with:
      | grounded   | alive   | x   | y   |
      | <grounded> | <alive> | 120 | 300 |
    Then the output is "no_footing"

    Examples:
      | grounded | alive |
      | false    | true  |
      | true     | false |

  Scenario: A wanderer comes back at the last footing of its partner
    When I run "place_wanderer" with:
      | partner_here | partner_alive | partner_home | has_footing | footing_x | footing_y | start_x | start_y |
      | true         | true          | false        | true        | 600       | 240       | 80      | 330     |
    Then the output is "beside_partner":
      | x   | y   |
      | 600 | 240 |

  Scenario Outline: A wanderer comes back at the start when its partner cannot take it in
    When I run "place_wanderer" with:
      | partner_here   | partner_alive   | partner_home   | has_footing   | footing_x | footing_y | start_x | start_y |
      | <partner_here> | <partner_alive> | <partner_home> | <has_footing> | 600       | 240       | 80      | 330     |
    Then the output is "at_start":
      | x  | y   |
      | 80 | 330 |

    Examples:
      | partner_here | partner_alive | partner_home | has_footing |
      | false        | true          | false        | true        |
      | true         | false         | false        | true        |
      | true         | true          | true         | true        |
      | true         | true          | false        | false       |
