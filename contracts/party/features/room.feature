Feature: Make a room and meet in it

  Scenario Outline: A room code has 5 characters without look-alikes
    When I run "check_room" with:
      | code   |
      | <code> |
    Then the output is "room":
      | code   |
      | <code> |

    Examples:
      | code  |
      | ABCDE |
      | Z2H9K |

  Scenario Outline: Any other code is not a room
    When I run "check_room" with:
      | code   |
      | <code> |
    Then the output is "bad_room"

    Examples:
      | code   |
      | ABCD   |
      | ABCDEF |
      | ABCD1  |
      | ABCDO  |
      | abcde  |

  Scenario: Two devices of one version play together
    When I run "greet" with:
      | ours | theirs |
      | 1    | 1      |
    Then the output is "welcome"

  Scenario: Two devices of different versions do not play together
    When I run "greet" with:
      | ours | theirs |
      | 2    | 1      |
    Then the output is "mismatch"

  Scenario: A version is 1 or more
    When I run "greet" with:
      | ours | theirs |
      | 0    | 1      |
    Then the input is rejected by "minimum" of "version"

  Scenario: The host runs the cavern
    When I run "split_roles" with:
      | hosting |
      | true    |
    Then the output is "host_role":
      | runs_world |
      | true       |

  Scenario: The guest shows the cavern of the host
    When I run "split_roles" with:
      | hosting |
      | false   |
    Then the output is "guest_role":
      | runs_world |
      | false      |
