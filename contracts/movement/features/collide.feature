Feature: Stop against stone and find a wall

  Scenario Outline: A body moving forward or down stops just before the solid
    When I run "collide" with:
      | axis   | position | size | speed   | solid_start | solid_size |
      | <axis> | 95       | 18   | <speed> | 100         | 40         |
    Then the output is "blocked_ahead":
      | position | speed | landed   |
      | 82       | 0     | <landed> |

    Examples:
      | axis | speed | landed |
      | x    | 280   | false  |
      | y    | 1     | true   |

  Scenario Outline: A body moving back or up is pushed out just after the solid
    When I run "collide" with:
      | axis   | position | size | speed   | solid_start | solid_size |
      | <axis> | 130      | 18   | <speed> | 100         | 40         |
    Then the output is "blocked_behind":
      | position | speed | landed |
      | 140      | 0     | false  |

    Examples:
      | axis | speed |
      | x    | -280  |
      | y    | -500  |
      | y    | 0     |

  Scenario Outline: A body only collides with a solid it is inside of
    When I run "collide" with:
      | axis | position   | size | speed | solid_start | solid_size |
      | x    | <position> | 18   | 280   | 100         | 40         |
    Then the input is rejected by "overlaps_the_solid" of "collide_request"

    Examples:
      | position |
      | 82       |
      | 140      |

  Scenario: The edges just inside the solid still collide
    When I run "collide" with:
      | axis | position | size | speed | solid_start | solid_size |
      | x    | 139.5    | 18   | -1    | 100         | 40         |
    Then the output is "blocked_behind":
      | position | speed | landed |
      | 140      | 0     | false  |

  Scenario: A move must be across or down
    When I run "collide" with:
      | axis | position | size | speed | solid_start | solid_size |
      | z    | 95       | 18   | 1     | 100         | 40         |
    Then the input is rejected by "enum" of "axis"

  Scenario: A body must have a size
    When I run "collide" with:
      | axis | position | size | speed | solid_start | solid_size |
      | x    | 95       | 0    | 1     | 100         | 40         |
    Then the input is rejected by "exclusiveMinimum" of "length"

  Scenario Outline: In the air, the right wall counts first, and else the left
    When I run "find_wall" with:
      | grounded | right   | left   |
      | false    | <right> | <left> |
    Then the output is "wall":
      | side   | surface   |
      | <side> | <surface> |

    Examples:
      | right | left  | side | surface |
      | stone | moss  | 1    | stone   |
      | moss  | none  | 1    | moss    |
      | none  | moss  | -1   | moss    |

  Scenario Outline: Standing, or with nothing beside it, the wanderer has no wall
    When I run "find_wall" with:
      | grounded   | right   | left   |
      | <grounded> | <right> | <left> |
    Then the output is "no_wall":
      | side |
      | 0    |

    Examples:
      | grounded | right | left |
      | true     | stone | moss |
      | false    | none  | none |

  Scenario: A side holds nothing, stone or moss
    When I run "find_wall" with:
      | grounded | right | left |
      | false    | sand  | none |
    Then the input is rejected by "enum" of "side_wall"

  Scenario: A wall is stone or moss
    When I check a "wall" with:
      | side | surface |
      | 1    | air     |
    Then the value is rejected by "enum" of "surface"
