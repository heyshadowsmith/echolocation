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
    Then the output is "bad_room":
      | code   |
      | <code> |

    Examples:
      | code   |
      | ABCD   |
      | ABCDEF |
      | ABCD1  |
      | ABCDO  |
      | abcde  |

  Scenario: A room request needs a code
    When I run "check_room" with:
      | code |
      |      |
    Then the input is rejected by "required" of "room_request"

  Scenario: A room needs its code
    When I check a "room" with:
      | code |
      |      |
    Then the value is rejected by "required" of "room"

  Scenario: A bad room needs its code
    When I check a "bad_room" with:
      | code |
      |      |
    Then the value is rejected by "required" of "bad_room"

  Scenario: Two devices of one version play together
    When I run "greet" with:
      | ours | theirs |
      | 1    | 1      |
    Then the output is "welcome":
      | version |
      | 1       |

  Scenario: Two devices of different versions do not play together
    When I run "greet" with:
      | ours | theirs |
      | 2    | 1      |
    Then the output is "mismatch":
      | ours | theirs |
      | 2    | 1      |

  Scenario: A version is 1 or more
    When I run "greet" with:
      | ours | theirs |
      | 0    | 1      |
    Then the input is rejected by "minimum" of "version"

  Scenario: A greeting needs both versions
    When I run "greet" with:
      | ours |
      | 1    |
    Then the input is rejected by "required" of "greeting"

  Scenario: A welcome needs its version
    When I check a "welcome" with:
      | version |
      |         |
    Then the value is rejected by "required" of "welcome"

  Scenario: A mismatch needs both versions
    When I check a "mismatch" with:
      | ours |
      | 1    |
    Then the value is rejected by "required" of "mismatch"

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

  Scenario: A role request needs to know who made the room
    When I run "split_roles" with:
      | hosting |
      |         |
    Then the input is rejected by "required" of "role_request"

  Scenario: A host role says that it runs the cavern
    When I check a "host_role" with:
      | runs_world |
      |            |
    Then the value is rejected by "required" of "host_role"

  Scenario: A guest role says that it does not run the cavern
    When I check a "guest_role" with:
      | runs_world |
      |            |
    Then the value is rejected by "required" of "guest_role"
