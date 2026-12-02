Feature: Aim and act with the keys and the pads

  Scenario Outline: The arrow keys aim the way they point
    When I run "key_aim" with:
      | left   | right   | up   | down   |
      | <left> | <right> | <up> | <down> |
    Then the output is "aim":
      | x   | y   |
      | <x> | <y> |

    Examples:
      | left  | right | up    | down  | x  | y  |
      | false | true  | false | false | 1  | 0  |
      | true  | false | true  | false | -1 | -1 |
      | true  | true  | false | true  | 0  | 1  |

  Scenario Outline: No key, or opposite keys, do not aim
    When I run "key_aim" with:
      | left   | right   | up   | down   |
      | <left> | <right> | <up> | <down> |
    Then the output is "no_aim"

    Examples:
      | left  | right | up    | down  |
      | false | false | false | false |
      | true  | true  | true  | true  |

  Scenario Outline: A pull past its reach aims
    When I run "pad_aim" with:
      | aim_x   | aim_y   | move_x | move_y |
      | <aim_x> | <aim_y> | 0.5    | 0      |
    Then the output is "pulled":
      | x       | y       |
      | <aim_x> | <aim_y> |

    Examples:
      | aim_x | aim_y |
      | 0.25  | 0     |
      | 0     | -0.5  |

  Scenario Outline: A small pull leaves the aim to a drag past its reach
    When I run "pad_aim" with:
      | aim_x   | aim_y | move_x   | move_y |
      | <aim_x> | 0     | <move_x> | 0      |
    Then the output is "dragged":
      | x        | y |
      | <move_x> | 0 |

    Examples:
      | aim_x | move_x |
      | 0.125 | 0.5    |
      | 0     | -0.375 |

  Scenario Outline: A small pull and a small drag do not aim
    When I run "pad_aim" with:
      | aim_x   | aim_y | move_x   | move_y |
      | <aim_x> | 0     | <move_x> | 0      |
    Then the output is "no_aim"

    Examples:
      | aim_x | move_x |
      | 0     | 0      |
      | 0.125 | 0.25   |

  Scenario Outline: The keys jump and pulse, and F gives the up keys to the aim
    When I run "map_keys" with:
      | aiming   | jump_key   | space   | e   |
      | <aiming> | <jump_key> | <space> | <e> |
    Then the output is "keys":
      | jump   | pulse   |
      | <jump> | <pulse> |

    Examples:
      | aiming | jump_key | space | e     | jump  | pulse |
      | false  | true     | false | false | true  | false |
      | false  | false    | true  | false | false | true  |
      | false  | false    | false | true  | false | true  |
      | true   | true     | true  | false | true  | false |
      | true   | true     | false | false | false | false |
      | true   | false    | false | true  | false | true  |
