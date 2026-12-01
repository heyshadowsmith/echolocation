Feature: Roll an eye

  Scenario: An eye rolls at 95 pixels per second
    When I run "roll_eye" with:
      | kind | x   | radius | dir | min_x | max_x | clatter | dt  |
      | eye  | 200 | 12     | 1   | 40    | 620   | 0.5     | 0.25 |
    Then the output is "rolled":
      | x      | dir | clatter | clatters |
      | 223.75 | 1   | 0.25    | false    |

  Scenario: An eye clatters when its time comes, and waits 0.42 seconds for the next
    When I run "roll_eye" with:
      | kind | x   | radius | dir | min_x | max_x | clatter | dt  |
      | eye  | 200 | 12     | -1  | 40    | 620   | 0.1     | 0.2 |
    Then the output is "rolled":
      | x   | dir | clatter | clatters |
      | 181 | -1  | 0.42    | true     |

  Scenario: A nest eye rolls at 70 percent
    When I run "roll_eye" with:
      | kind | x   | radius | dir | min_x | max_x | clatter | dt  |
      | nest | 200 | 17     | 1   | 40    | 620   | 1       | 0.2 |
    Then the output is "rolled":
      | x     | dir | clatter | clatters |
      | 213.3 | 1   | 0.8     | false    |

  Scenario: A hatchling rolls at 170 percent, and turns at the end of its floor
    When I run "roll_eye" with:
      | kind      | x   | radius | dir | min_x | max_x | clatter | dt  |
      | hatchling | 600 | 7      | 1   | 40    | 620   | 1       | 0.2 |
    Then the output is "rolled":
      | x   | dir | clatter | clatters |
      | 613 | -1  | 0.8     | false    |

  Scenario: An eye turns at the start of its floor
    When I run "roll_eye" with:
      | kind | x  | radius | dir | min_x | max_x | clatter | dt  |
      | eye  | 55 | 12     | -1  | 40    | 620   | 1       | 0.2 |
    Then the output is "rolled":
      | x  | dir | clatter | clatters |
      | 52 | 1   | 0.8     | false    |

  Scenario Outline: An eye roll that breaks a rule is rejected
    When I run "roll_eye" with:
      | kind   | x   | radius   | dir | min_x | max_x | clatter | dt  |
      | <kind> | 200 | <radius> | 1   | 40    | 620   | 1       | 0.2 |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule          | definition | kind  | radius |
      | enum          | eye_kind   | giant | 12     |
      | sized_by_kind | eye_roll   | nest  | 12     |
      | sized_by_kind | eye_roll   | eye   | 7      |

  Scenario: An eye roll needs each value
    When I run "roll_eye" with:
      | kind | x   |
      | eye  | 200 |
    Then the input is rejected by "required" of "eye_roll"

  Scenario: A rolled eye needs each value
    When I check a "rolled" with:
      | x   |
      | 200 |
    Then the value is rejected by "required" of "rolled"
