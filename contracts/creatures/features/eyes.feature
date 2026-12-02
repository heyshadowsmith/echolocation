Feature: Roll an eye

  Scenario: An eye rolls on
    When I run "roll_eye" with:
      | kind | x   | radius | dir | min_x | max_x | clatter | dt   |
      | eye  | 200 | 12     | 1   | 40    | 620   | 0.5     | 0.25 |
    Then the output is "rolled":
      | dir | clatter | clatters |
      | 1   | 0.25    | false    |

  Scenario: An eye clatters when its time comes
    When I run "roll_eye" with:
      | kind | x   | radius | dir | min_x | max_x | clatter | dt  |
      | eye  | 200 | 12     | -1  | 40    | 620   | 0.1     | 0.2 |
    Then the output is "rolled":
      | dir | clatters |
      | -1  | true     |

  Scenario: A nest eye rolls on
    When I run "roll_eye" with:
      | kind | x   | radius | dir | min_x | max_x | clatter | dt  |
      | nest | 200 | 17     | 1   | 40    | 620   | 1       | 0.2 |
    Then the output is "rolled":
      | dir | clatter | clatters |
      | 1   | 0.8     | false    |

  Scenario: A hatchling turns at the end of its floor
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
      | rule | definition | kind  | radius |
      | enum | eye_kind   | giant | 12     |
