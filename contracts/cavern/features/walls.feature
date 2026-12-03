Feature: Shatter a hollow wall

  Scenario: A whole wall that a pebble hits is struck
    When I run "shatter_wall" with:
      | state | hit  | timer | dt   |
      | whole | true | 0     | 0.25 |
    Then the output is "struck":
      | state  | struck | shattered | wipes_ink |
      | struck | true   | false     | false     |

  Scenario: A whole wall that nothing hits stands
    When I run "shatter_wall" with:
      | state | hit   | timer | dt   |
      | whole | false | 0     | 0.25 |
    Then the output is "stands":
      | state | timer | struck | shattered | wipes_ink |
      | whole | 0     | false  | false     | false     |

  Scenario: A struck wall shakes while its time lasts
    When I run "shatter_wall" with:
      | state  | hit   | timer | dt   |
      | struck | false | 0.5   | 0.25 |
    Then the output is "shakes":
      | state  | timer | struck | shattered | wipes_ink |
      | struck | 0.25  | false  | false     | false     |

  Scenario: A struck wall shatters when its time is over, its ink goes, and another hit does not strike it again
    When I run "shatter_wall" with:
      | state  | hit  | timer | dt   |
      | struck | true | 0.25  | 0.25 |
    Then the output is "shatters":
      | state | timer | struck | shattered | wipes_ink |
      | open  | 0     | false  | true      | true      |

  Scenario: An open wall stays open, and a hit does not close it
    When I run "shatter_wall" with:
      | state | hit  | timer | dt   |
      | open  | true | 0     | 0.25 |
    Then the output is "stays_open":
      | state | timer | struck | shattered | wipes_ink |
      | open  | 0     | false  | false     | false     |

  Scenario Outline: A wall request that breaks a rule is rejected
    When I run "shatter_wall" with:
      | state   | hit   | timer | dt   |
      | <state> | false | 0     | <dt> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule             | definition | state  | dt   |
      | enum             | wall_state | molten | 0.1  |
      | exclusiveMinimum | step       | whole  | 0    |
      | maximum          | step       | whole  | 0.26 |
