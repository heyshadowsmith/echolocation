Feature: Plan ink, measure danger, light the exit and fade waves

  Scenario Outline: A sound casts rays, and its ink lasts
    When I run "plan_ink" with:
      | radius   | dark   |
      | <radius> | <dark> |
    Then the output is "ink_plan"

    Examples:
      | radius | dark  |
      | 10     | false |
      | 300    | false |
      | 5000   | false |
      | 300    | true  |

  Scenario: An ink request needs a radius above 0
    When I run "plan_ink" with:
      | radius | dark  |
      | 0      | false |
    Then the input is rejected by "exclusiveMinimum" of "radius"

  Scenario Outline: An ink plan needs a count of rays from 0
    When I check an "ink_plan" with:
      | rays   | lasts |
      | <rays> | 4     |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule    | definition | rays |
      | minimum | count      | -1   |

  Scenario Outline: The music follows the nearest threat
    When I run "measure_danger" with:
      | hunters   | eyes   | spiders   |
      | <hunters> | <eyes> | <spiders> |
    Then the output is "danger"

    Examples:
      | hunters                               | eyes  | spiders                              |
      | []                                    | []    | []                                   |
      | [{"mode": "charge", "distance": 900}] | []    | []                                   |
      | [{"mode": "search", "distance": 900}] | []    | []                                   |
      | [{"mode": "patrol", "distance": 160}] | []    | []                                   |
      | []                                    | [0]   | []                                   |
      | []                                    | []    | [{"mode": "rush", "distance": 900}]  |
      | []                                    | [900] | [{"mode": "crawl", "distance": 130}] |

  Scenario Outline: A danger request that breaks a rule is rejected
    When I run "measure_danger" with:
      | hunters   | eyes   | spiders |
      | <hunters> | <eyes> | []      |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule    | definition  | hunters                            | eyes |
      | enum    | threat_mode | [{"mode": "sleep", "distance": 1}] | []   |
      | minimum | distance    | []                                 | [-1] |

  Scenario Outline: A danger is from 0 to 1
    When I check a "danger" with:
      | tension   |
      | <tension> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule    | definition | tension |
      | minimum | level      | -0.1    |
      | maximum | level      | 1.1     |

  Scenario: A wave lights the exit
    When I run "light_exit" with:
      | touched | lit | dt   |
      | true    | 0   | 0.25 |
    Then the output is "glow"

  Scenario: The light of the exit fades to 0
    When I run "light_exit" with:
      | touched | lit | dt   |
      | false   | 1   | 0.25 |
    Then the output is "glow":
      | lit  |
      | 0.75 |

  Scenario Outline: A glow request needs a step that is in range
    When I run "light_exit" with:
      | touched | lit | dt   |
      | false   | 1   | <dt> |
    Then the input is rejected by "<rule>" of "step"

    Examples:
      | rule             | dt   |
      | exclusiveMinimum | 0    |
      | maximum          | 0.26 |

  Scenario: A wave spreads until its front passes its radius by its margin
    When I run "fade_wave" with:
      | front | radius | margin |
      | 359   | 300    | 60     |
    Then the output is "spreading"

  Scenario: A wave is gone when its front passes its radius by its margin
    When I run "fade_wave" with:
      | front | radius | margin |
      | 360   | 300    | 60     |
    Then the output is "faded"

  Scenario: A sound in an echo hall comes back from across the hall
    When I run "echo_sound" with:
      | inside | echo  | x   | left | right |
      | true   | false | 250 | 100  | 800   |
    Then the output is "returns":
      | x   |
      | 650 |

  Scenario Outline: A sound outside a hall, or an echo, does not come back
    When I run "echo_sound" with:
      | inside   | echo   | x   | left | right |
      | <inside> | <echo> | 250 | 100  | 800   |
    Then the output is "fades"

    Examples:
      | inside | echo  |
      | false  | false |
      | true   | true  |
