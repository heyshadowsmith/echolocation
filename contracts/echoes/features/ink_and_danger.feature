Feature: Plan ink, measure danger, light the exit and fade waves

  Scenario Outline: A sound casts rays by its radius, and its ink lasts 4 seconds
    When I run "plan_ink" with:
      | radius   |
      | <radius> |
    Then the output is "ink_plan":
      | rays   | lasts |
      | <rays> | 4     |

    Examples:
      | radius | rays |
      | 10     | 48   |
      | 300    | 120  |
      | 5000   | 240  |

  Scenario: An ink request needs a radius above 0
    When I run "plan_ink" with:
      | radius |
      | 0      |
    Then the input is rejected by "exclusiveMinimum" of "radius"

  Scenario Outline: An ink plan needs a count of rays from 0
    When I check an "ink_plan" with:
      | rays   | lasts |
      | <rays> | 4     |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition | rays |
      | minimum  | count      | -1   |

  Scenario Outline: The music is as tense as the nearest threat
    When I run "measure_danger" with:
      | hunters   | eyes   | spiders   |
      | <hunters> | <eyes> | <spiders> |
    Then the output is "danger":
      | tension   |
      | <tension> |

    Examples:
      | hunters                                  | eyes  | spiders                               | tension |
      | []                                       | []    | []                                    | 0       |
      | [{"mode": "charge", "distance": 900}]    | []    | []                                    | 1       |
      | [{"mode": "search", "distance": 900}]    | []    | []                                    | 0.7     |
      | [{"mode": "patrol", "distance": 160}]    | []    | []                                    | 0.175   |
      | []                                       | [0]   | []                                    | 0.5     |
      | []                                       | []    | [{"mode": "rush", "distance": 900}]   | 0.8     |
      | []                                       | [900] | [{"mode": "crawl", "distance": 130}]  | 0.25    |

  Scenario Outline: A danger request that breaks a rule is rejected
    When I run "measure_danger" with:
      | hunters   | eyes   | spiders |
      | <hunters> | <eyes> | []      |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition | hunters                              | eyes |
      | enum     | threat_mode | [{"mode": "sleep", "distance": 1}]  | []   |
      | minimum  | distance   | []                                   | [-1] |

  Scenario Outline: A danger is from 0 to 1
    When I check a "danger" with:
      | tension   |
      | <tension> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition | tension |
      | minimum  | level      | -0.1    |
      | maximum  | level      | 1.1     |

  Scenario: A wave lights the exit for 2.5 seconds
    When I run "light_exit" with:
      | touched | lit | dt   |
      | true    | 0   | 0.25 |
    Then the output is "glow":
      | lit |
      | 2.5 |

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

  Scenario: A young wave still spreads
    When I run "fade_wave" with:
      | age  | radius |
      | 0.25 | 300    |
    Then the output is "spreading":
      | front |
      | 180   |

  Scenario: A wave is gone when its front is 60 past its radius
    When I run "fade_wave" with:
      | age | radius |
      | 0.5 | 300    |
    Then the output is "faded":
      | front |
      | 360   |
