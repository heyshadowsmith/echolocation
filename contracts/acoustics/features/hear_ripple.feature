Feature: An Acoustophobe hears a ripple

  Scenario: A hunter in reach charges the origin of the sound, not the player
    When I run "hear_ripple" with:
      | hunter_x | hunter_y | origin_x | origin_y | player_x | player_y | radius |
      | 500      | 600      | 400      | 600      | 900      | 200      | 210    |
    Then the output is "charge":
      | target_x | target_y |
      | 400      | 600      |

  Scenario: A hunter on the edge of the radius hears the ripple
    When I run "hear_ripple" with:
      | hunter_x | hunter_y | origin_x | origin_y | player_x | player_y | radius |
      | 300      | 400      | 0        | 0        | 0        | 0        | 500    |
    Then the output is "charge":
      | target_x | target_y |
      | 0        | 0        |

  Scenario: A hunter out of reach does not hear the ripple
    When I run "hear_ripple" with:
      | hunter_x | hunter_y | origin_x | origin_y | player_x | player_y | radius |
      | 900      | 600      | 400      | 600      | 400      | 600      | 110    |
    Then the output is "unheard":
      | radius |
      | 110    |

  Scenario: A hearing request needs each position
    When I run "hear_ripple" with:
      | hunter_x | hunter_y | origin_x | origin_y | player_x | radius |
      | 900      | 600      | 400      | 600      | 400      | 110    |
    Then the input is rejected by "required" of "hearing_request"

  Scenario: A charge needs a target
    When I check a "charge" with:
      | target_x |
      | 400      |
    Then the value is rejected by "required" of "charge"

  Scenario: An unheard ripple names its radius
    When I check an "unheard" with:
      | radius |
      |        |
    Then the value is rejected by "required" of "unheard"
