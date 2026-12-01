Feature: Leave the threshold

  Scenario Outline: The wanderer leaves on a new press after 2.5 seconds
    When I run "leave_threshold" with:
      | lingered   | released | pressed |
      | <lingered> | true     | true    |
    Then the output is "leave":
      | released |
      | true     |

    Examples:
      | lingered |
      | 2.5      |
      | 30       |

  Scenario Outline: The wanderer stays until the keys are let go and pressed again
    When I run "leave_threshold" with:
      | lingered   | released   | pressed   |
      | <lingered> | <released> | <pressed> |
    Then the output is "stay":
      | released |
      | <result> |

    Examples:
      | lingered | released | pressed | result |
      | 2.49     | true     | true    | true   |
      | 1        | false    | false   | false  |
      | 2.5      | false    | true    | false  |
      | 2.5      | false    | false   | true   |
      | 3        | true     | false   | true   |

  Scenario: The time at the threshold is never negative
    When I run "leave_threshold" with:
      | lingered | released | pressed |
      | -1       | false    | false   |
    Then the input is rejected by "minimum" of "seconds"

  Scenario: A threshold request needs each value
    When I run "leave_threshold" with:
      | lingered |
      | 3        |
    Then the input is rejected by "required" of "threshold_request"

  Scenario: Leaving needs the state of the keys
    When I check a "leave" with:
      | released |
      |          |
    Then the value is rejected by "required" of "leave"

  Scenario: Staying needs the state of the keys
    When I check a "stay" with:
      | released |
      |          |
    Then the value is rejected by "required" of "stay"
