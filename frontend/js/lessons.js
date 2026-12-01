// =====================================================================
// lessons.js
// All the course content lives here.
//
// The course is a list of "worlds" (modules). Each world has lessons.
// Every lesson has:
//   id       - a short unique name used in the page address
//   title    - the lesson name
//   xp       - points the student gets for finishing it
//   story    - what Bitto the robot says at the start (the fun part)
//   concept  - the explanation (HTML)
//   example  - example Python code the student can try
//   task     - what the student must do (HTML)
//   starter  - code that is put in the editor at the start
//   hint     - a small help
//   solution - one correct answer
//   check    - Python code that tests the student's answer.
//              It runs AFTER the student's code, with the same variables.
//              It can also use __output__ (everything the code printed)
//              and __source__ (the student's code as text).
//              If an "assert" fails, its message is shown to the student.
//
// IMPORTANT when writing Python inside these strings:
//   - Python code must start at the very left (no extra spaces in front).
//   - Do not use backslashes (like \n) or backticks inside the Python code.
// =====================================================================

const COURSE = [
  // -------------------------------------------------------------------
  // WORLD 1: PYTHON
  // -------------------------------------------------------------------
  {
    id: "python",
    title: "Python Village",
    color: "#22a06b",
    description: "Learn to talk to computers. Variables, loops, lists and functions.",
    badge: { name: "Pythonista" },
    lessons: [
      {
        id: "py-1",
        title: "Hello, Bitto!",
        xp: 50,
        story: "Beep boop! I am <b>Bitto</b>, a tiny robot with a BIG dream: I want to become an AI! But right now I can't even say hello. Can you teach me to talk?",
        concept: `
<p><code>print()</code> shows something on the screen. Whatever you put inside the brackets, Python will say out loud.</p>
<p>A <b>variable</b> is a box with a name sticker on it. You put a value inside the box and use the name later.</p>
<pre><code>robot_name = "Bitto"    # text goes inside quotes (this is called a "string")
battery = 95             # numbers don't need quotes</code></pre>
<p>Lines starting with <code>#</code> are <b>comments</b>. Python ignores them. They are notes for humans.</p>
<p class="fun-fact">Fun fact: the first program almost every coder writes prints "Hello, World!". You are now part of a very old tradition.</p>`,
        example: `# print() shows something on the screen
print("Hello, World!")

# A variable is a box with a name
robot_name = "Bitto"
battery = 95

print(robot_name)
print("Battery level:", battery)`,
        task: `
<p>1. Create a variable <code>my_name</code> with your name inside it.</p>
<p>2. Create a variable <code>favourite_snack</code> (samosa? pizza?).</p>
<p>3. Print both variables so Bitto can hear them.</p>`,
        starter: `# 1. Put your name inside the quotes
my_name = ""

# 2. Make a variable called favourite_snack


# 3. Print both variables
`,
        hint: "Text needs quotes: favourite_snack = \"samosa\". To print a variable write print(my_name) - no quotes around the variable name!",
        solution: `my_name = "Asha"
favourite_snack = "samosa"

print(my_name)
print(favourite_snack)`,
        check: `assert "my_name" in globals(), "I can't find a variable called my_name."
assert isinstance(my_name, str) and my_name.strip() != "", "my_name is empty! Write your name inside the quotes."
assert "favourite_snack" in globals(), "Create a variable called favourite_snack."
assert isinstance(favourite_snack, str) and favourite_snack.strip() != "", "favourite_snack should be some text in quotes, for example 'samosa'."
assert my_name in __output__, "Bitto didn't hear your name. Use print(my_name)."
assert favourite_snack in __output__, "Print your favourite_snack too!"`,
      },
      {
        id: "py-2",
        title: "Chai Stall Maths",
        xp: 50,
        story: "I opened a chai stall to save money for a battery upgrade. But my calculator chip is broken! Help me count my money.",
        concept: `
<p>Python is a super calculator. These are the maths symbols (operators):</p>
<pre><code>+    add            5 + 2   gives 7
-    subtract       5 - 2   gives 3
*    multiply       5 * 2   gives 10
/    divide         5 / 2   gives 2.5
//   whole divide   5 // 2  gives 2   (throws away the decimal part)
%    remainder      5 % 2   gives 1
**   power          5 ** 2  gives 25</code></pre>
<p>Whole numbers are called <b>int</b> (like 7). Numbers with a decimal point are called <b>float</b> (like 2.5).</p>
<p>You can do maths with variables too: <code>total = cups * price</code>.</p>
<p class="fun-fact"><code>//</code> is very useful for questions like "how many FULL packets can I buy?" because you can't buy half a packet of biscuits.</p>`,
        example: `cups_sold = 12
price_per_cup = 15

total = cups_sold * price_per_cup
print("Total money:", total)

print(17 // 5)   # 3  (how many full 5s fit in 17)
print(17 % 5)    # 2  (what is left over)
print(2 ** 10)   # 1024`,
        task: `
<p>Bitto sold <b>35 cups</b> at <b>₹12</b> each and spent <b>₹150</b> on milk and tea leaves. A battery costs <b>₹40</b>.</p>
<p>1. Calculate <code>earnings</code> (cups × price).</p>
<p>2. Calculate <code>profit</code> (earnings minus the cost).</p>
<p>3. Calculate <code>batteries</code>: how many FULL batteries Bitto can buy with the profit.</p>
<p>Use the variables, don't just type the answer!</p>`,
        starter: `cups_sold = 35
price_per_cup = 12
cost_of_milk_and_tea = 150
battery_price = 40

# 1. How much money did Bitto earn?
earnings = 0

# 2. Profit = earnings minus the cost
profit = 0

# 3. How many FULL batteries can Bitto buy? (hint: //)
batteries = 0

print("Earnings:", earnings)
print("Profit:", profit)
print("Batteries:", batteries)`,
        hint: "earnings = cups_sold * price_per_cup. Then profit = earnings - cost_of_milk_and_tea. For batteries use profit // battery_price.",
        solution: `cups_sold = 35
price_per_cup = 12
cost_of_milk_and_tea = 150
battery_price = 40

earnings = cups_sold * price_per_cup
profit = earnings - cost_of_milk_and_tea
batteries = profit // battery_price

print("Earnings:", earnings)
print("Profit:", profit)
print("Batteries:", batteries)`,
        check: `assert earnings == 420, "earnings should be cups_sold * price_per_cup. Right now it is " + str(earnings)
assert profit == 270, "profit should be earnings - cost_of_milk_and_tea. Right now it is " + str(profit)
assert batteries == 6, "batteries should be profit // battery_price (whole-number division). Right now it is " + str(batteries)
assert __source__.count("price_per_cup") >= 2, "Use the variables (like cups_sold * price_per_cup) instead of typing the answer directly."`,
      },
      {
        id: "py-3",
        title: "Bitto's Name Tag",
        xp: 50,
        story: "I'm going to a robot party and I need a shiny name tag. Can you help me play with text?",
        concept: `
<p>Text in Python is called a <b>string</b>. Strings have useful tools (methods):</p>
<pre><code>city = "Pune"
len(city)        # 4   (number of characters)
city.upper()     # "PUNE"
city.lower()     # "pune"
city[0]          # "P" (counting starts at 0, not 1!)
"Hi " + city     # "Hi Pune"  (+ joins strings)</code></pre>
<p>The easiest way to mix text and variables is an <b>f-string</b>. Put <code>f</code> before the quotes and variables inside <code>{ }</code>:</p>
<pre><code>temperature = 31
print(f"{city} is {temperature} degrees today")</code></pre>
<p class="fun-fact">Spaces are characters too! <code>len("a b")</code> is 3.</p>`,
        example: `city = "Pune"
print(len(city))
print(city.upper())
print(city[0])

greeting = "Namaste, " + city
print(greeting)

temperature = 31
print(f"{city} is {temperature} degrees today")`,
        task: `
<p>1. Make <code>full_name</code>: join <code>first</code> and <code>last</code> with a space, in UPPERCASE → <code>"BITTO ROBOT"</code></p>
<p>2. Make <code>name_length</code>: the number of characters in <code>full_name</code>.</p>
<p>3. Make <code>intro</code> with an f-string, exactly like this:<br><code>Hi, I am BITTO ROBOT and my name has 11 letters!</code></p>
<p>4. Print <code>intro</code>.</p>`,
        starter: `first = "bitto"
last = "robot"

# 1. Join first and last with a space, and make it UPPERCASE
full_name = ""

# 2. Count the characters in full_name (the space counts too!)
name_length = 0

# 3. Build the sentence with an f-string
intro = ""

print(intro)`,
        hint: "full_name = (first + \" \" + last).upper(). name_length = len(full_name). intro = f\"Hi, I am {full_name} and my name has {name_length} letters!\"",
        solution: `first = "bitto"
last = "robot"

full_name = (first + " " + last).upper()
name_length = len(full_name)
intro = f"Hi, I am {full_name} and my name has {name_length} letters!"

print(intro)`,
        check: `assert full_name == "BITTO ROBOT", "full_name should be 'BITTO ROBOT'. You have: '" + str(full_name) + "'"
assert name_length == 11, "name_length should be len(full_name), which is 11. You have: " + str(name_length)
assert intro == "Hi, I am BITTO ROBOT and my name has 11 letters!", "intro is not exactly right. You have: '" + str(intro) + "'"
assert "{" in __source__, "Use an f-string to build intro, like f'Hi, I am {full_name} ...'"
assert intro in __output__, "Don't forget to print(intro)."`,
      },
      {
        id: "py-4",
        title: "Cricket Commentator",
        xp: 60,
        story: "I got a job as a cricket commentator! But I don't know what to shout when a batter scores runs. Teach me to make decisions!",
        concept: `
<p><code>if</code> lets your code make decisions. Python checks the conditions from top to bottom and runs the FIRST one that is true:</p>
<pre><code>temperature = 12

if temperature &lt; 15:
    print("Too cold! Bitto wants chai")
elif temperature &lt; 30:
    print("Nice weather")
else:
    print("Too hot! Bitto wants ice cream")</code></pre>
<p>Notice the <b>colon</b> <code>:</code> at the end and the <b>4 spaces</b> before the lines inside. Python uses spaces to know what is "inside" the if.</p>
<p>Comparisons: <code>==</code> equal, <code>!=</code> not equal, <code>&gt;</code>, <code>&lt;</code>, <code>&gt;=</code>, <code>&lt;=</code>. You can combine them with <code>and</code> / <code>or</code>.</p>
<p class="fun-fact"><code>=</code> puts a value in a box. <code>==</code> asks a question "are these equal?". Mixing them up is the most famous beginner bug!</p>`,
        example: `temperature = 12

if temperature < 15:
    print("Too cold! Bitto wants chai")
elif temperature < 30:
    print("Nice weather")
else:
    print("Too hot! Bitto wants ice cream")`,
        task: `
<p>Set the variable <code>status</code> using <code>if / elif / else</code>:</p>
<p>• 100 or more runs → <code>"century"</code><br>
• 50 or more runs → <code>"half century"</code><br>
• less than 50 → <code>"keep batting"</code></p>
<p>Bitto will test your code with other scores too, so don't cheat. Try changing <code>runs</code> yourself to test it!</p>`,
        starter: `runs = 87

# Decide the status using if / elif / else
#   100 or more  -> "century"
#   50 or more   -> "half century"
#   less than 50 -> "keep batting"
status = ""

print("Status:", status)`,
        hint: "Start with the biggest number first: if runs >= 100: ... elif runs >= 50: ... else: ... Remember the colon and the 4 spaces!",
        solution: `runs = 87

if runs >= 100:
    status = "century"
elif runs >= 50:
    status = "half century"
else:
    status = "keep batting"

print("Status:", status)`,
        check: `assert "if" in __source__ and "else" in __source__, "Use if / elif / else to decide the status."
assert status == "half century", "With runs = 87, status should be 'half century'. You have: '" + str(status) + "'"
test_cases = [[120, "century"], [100, "century"], [50, "half century"], [20, "keep batting"], [0, "keep batting"]]
for test_case in test_cases:
    test_runs = test_case[0]
    expected_status = test_case[1]
    test_space = {}
    exec(__source__.replace("runs = 87", "runs = " + str(test_runs), 1), test_space)
    assert test_space["status"] == expected_status, "When runs = " + str(test_runs) + ", status should be '" + expected_status + "' but your code gave '" + str(test_space["status"]) + "'"`,
      },
      {
        id: "py-5",
        title: "Push-up Loops",
        xp: 60,
        story: "My gym trainer says I must do 100 push-ups. Writing 100 print lines is boring. Is there a lazy way? (Yes! It's called a LOOP.)",
        concept: `
<p>A <b>for loop</b> repeats code for every item. <code>range(1, 6)</code> gives the numbers 1, 2, 3, 4, 5 (it stops BEFORE 6).</p>
<pre><code>for number in range(1, 6):
    print("Push-up number", number)</code></pre>
<p>A very common pattern is an <b>accumulator</b>: start at 0 and keep adding.</p>
<pre><code>total = 0
for number in range(1, 6):
    total = total + number    # 0+1, then +2, then +3 ...
print(total)                  # 15</code></pre>
<p>A <b>while loop</b> repeats as long as a condition is true:</p>
<pre><code>battery = 3
while battery &gt; 0:
    print("Working... battery", battery)
    battery = battery - 1</code></pre>
<p class="fun-fact">If the condition never becomes false, the loop runs forever. If that happens, press the Stop button!</p>`,
        example: `for number in range(1, 6):
    print("Push-up number", number)

total = 0
for number in range(1, 6):
    total = total + number
print("Total:", total)

battery = 3
while battery > 0:
    print("Working... battery", battery)
    battery = battery - 1`,
        task: `
<p>1. Use a loop to add up all numbers from 1 to 100. Store it in <code>total</code>.</p>
<p>2. Use a loop to print the 7 times table, in this format:</p>
<pre><code>7 x 1 = 7
7 x 2 = 14
...
7 x 10 = 70</code></pre>`,
        starter: `# Part 1: add up all numbers from 1 to 100 using a loop
total = 0
# write your loop here


print("Total:", total)

# Part 2: print the 7 times table (7 x 1 = 7 ... 7 x 10 = 70)
# write your loop here
`,
        hint: "Part 1: for number in range(1, 101): total = total + number. Part 2: for number in range(1, 11): print(f\"7 x {number} = {7 * number}\")",
        solution: `total = 0
for number in range(1, 101):
    total = total + number

print("Total:", total)

for number in range(1, 11):
    print(f"7 x {number} = {7 * number}")`,
        check: `assert "for" in __source__ or "while" in __source__, "Use a for loop (or a while loop)!"
assert total == 5050, "total should be 5050. You got " + str(total) + ". Tip: range(1, 101) stops BEFORE 101."
for number in range(1, 11):
    expected_line = "7 x " + str(number) + " = " + str(7 * number)
    assert expected_line in __output__, "I can't find the line '" + expected_line + "' in your output."`,
      },
      {
        id: "py-6",
        title: "Bitto's Score Card",
        xp: 60,
        story: "My robot friends took a quiz and I have to keep all their scores. One variable per score? No way. I need a LIST!",
        concept: `
<p>A <b>list</b> keeps many values in one variable, in order:</p>
<pre><code>snacks = ["samosa", "vada pav", "dosa"]
snacks[0]              # "samosa"  (first item is index 0)
snacks[-1]             # "dosa"    (-1 means the last item)
snacks.append("idli")  # add to the end
len(snacks)            # 4</code></pre>
<p>Lists of numbers have handy helpers: <code>sum(numbers)</code>, <code>max(numbers)</code>, <code>min(numbers)</code>, <code>sorted(numbers)</code>.</p>
<p>You can loop through a list and build a new one:</p>
<pre><code>prices = [10, 50, 25, 80]
cheap = []
for price in prices:
    if price &lt; 30:
        cheap.append(price)
print(cheap)    # [10, 25]</code></pre>`,
        example: `snacks = ["samosa", "vada pav", "dosa"]
print(snacks[0])
print(snacks[-1])

snacks.append("idli")
print(snacks, len(snacks))

prices = [10, 50, 25, 80]
cheap = []
for price in prices:
    if price < 30:
        cheap.append(price)
print("Cheap ones:", cheap)
print("Most expensive:", max(prices))`,
        task: `
<p>1. Add the new score <code>88</code> to the end of <code>scores</code>.</p>
<p>2. <code>highest</code> = the biggest score.</p>
<p>3. <code>average</code> = sum of scores divided by how many scores there are.</p>
<p>4. <code>passed</code> = a new list with only the scores that are 50 or more (use a loop).</p>`,
        starter: `scores = [45, 78, 12, 99, 63]

# 1. Add the new score 88 to the end of the list


# 2. Find the highest score
highest = 0

# 3. Find the average score
average = 0

# 4. Make a list of passing scores (50 or more) using a loop
passed = []


print("Scores:", scores)
print("Highest:", highest)
print("Average:", average)
print("Passed:", passed)`,
        hint: "scores.append(88). highest = max(scores). average = sum(scores) / len(scores). For passed: for score in scores: if score >= 50: passed.append(score)",
        solution: `scores = [45, 78, 12, 99, 63]

scores.append(88)
highest = max(scores)
average = sum(scores) / len(scores)

passed = []
for score in scores:
    if score >= 50:
        passed.append(score)

print("Scores:", scores)
print("Highest:", highest)
print("Average:", average)
print("Passed:", passed)`,
        check: `assert scores == [45, 78, 12, 99, 63, 88], "scores should end with 88. Use scores.append(88). You have: " + str(scores)
assert highest == 99, "highest should be 99. Try max(scores)."
assert abs(average - 385 / 6) < 0.01, "average should be sum(scores) / len(scores), about 64.17. You have: " + str(average)
assert passed == [78, 99, 63, 88], "passed should be [78, 99, 63, 88]. You have: " + str(passed)`,
      },
      {
        id: "py-7",
        title: "Bitto's Phonebook",
        xp: 60,
        story: "I keep forgetting my friends' marks. I need a phonebook where I look up a NAME and get a VALUE. Python calls it a dictionary!",
        concept: `
<p>A <b>dictionary</b> stores <b>key → value</b> pairs, like a real dictionary stores word → meaning.</p>
<pre><code>ages = {"Bitto": 1, "Chintu": 12}
ages["Bitto"]          # 1
ages["Mona"] = 15      # add a new pair
len(ages)              # 3</code></pre>
<p>Loop through keys and values together with <code>.items()</code>:</p>
<pre><code>for name, age in ages.items():
    print(name, "is", age, "years old")</code></pre>
<p class="fun-fact">Dictionaries are everywhere in data science. A row of data, a JSON file from a website, settings of a model... all dictionaries!</p>`,
        example: `ages = {"Bitto": 1, "Chintu": 12}
print(ages["Bitto"])

ages["Mona"] = 15
print(ages)

for name, age in ages.items():
    print(name, "is", age, "years old")`,
        task: `
<p>1. Add <code>"Kabir"</code> with <code>74</code> marks to the <code>marks</code> dictionary.</p>
<p>2. Use a loop to find the <code>topper</code> (name with the highest marks) and <code>best_marks</code>.</p>
<p>3. Count how many students scored more than 70 → <code>count_above_70</code>.</p>`,
        starter: `marks = {"Asha": 82, "Ravi": 67, "Meera": 91}

# 1. Add Kabir with 74 marks


# 2. Find the topper using a loop
topper = ""
best_marks = 0


# 3. Count how many students scored more than 70
count_above_70 = 0


print("Topper:", topper, "with", best_marks)
print("Above 70:", count_above_70)`,
        hint: "marks[\"Kabir\"] = 74. Then: for name, score in marks.items(): if score > best_marks: best_marks = score and topper = name. Also: if score > 70: count_above_70 = count_above_70 + 1",
        solution: `marks = {"Asha": 82, "Ravi": 67, "Meera": 91}

marks["Kabir"] = 74

topper = ""
best_marks = 0
count_above_70 = 0

for name, score in marks.items():
    if score > best_marks:
        best_marks = score
        topper = name
    if score > 70:
        count_above_70 = count_above_70 + 1

print("Topper:", topper, "with", best_marks)
print("Above 70:", count_above_70)`,
        check: `assert marks.get("Kabir") == 74, "Add Kabir to the dictionary: marks['Kabir'] = 74"
assert len(marks) == 4, "marks should have 4 students now."
assert topper == "Meera", "topper should be 'Meera'. You have: '" + str(topper) + "'"
assert best_marks == 91, "best_marks should be 91. You have: " + str(best_marks)
assert count_above_70 == 3, "count_above_70 should be 3 (Asha, Meera, Kabir). You have: " + str(count_above_70)`,
      },
      {
        id: "py-8",
        title: "Teach Bitto Tricks",
        xp: 70,
        story: "Every time I want to do something, you write the same code again and again. Let's put tricks in a box and give the box a name. That box is a FUNCTION!",
        concept: `
<p>A <b>function</b> is a reusable recipe. You give it inputs (parameters), it gives back an output with <code>return</code>.</p>
<pre><code>def add_gst(price):
    total = price * 1.18
    return total

print(add_gst(100))   # 118.0
print(add_gst(500))   # 590.0</code></pre>
<p>Functions can have many parameters and can contain if/else and loops:</p>
<pre><code>def bigger(a, b):
    if a &gt; b:
        return a
    return b</code></pre>
<p><code>print</code> only SHOWS a value. <code>return</code> GIVES it back so you can store it in a variable.</p>
<p class="fun-fact">In ML, a trained model is basically one big function: data goes in, a prediction comes out!</p>`,
        example: `def add_gst(price):
    total = price * 1.18
    return total

print(add_gst(100))
print(add_gst(500))

def bigger(a, b):
    if a > b:
        return a
    return b

print(bigger(3, 9))`,
        task: `
<p>Write three functions:</p>
<p>1. <code>celsius_to_fahrenheit(celsius)</code> → returns <code>celsius * 9 / 5 + 32</code></p>
<p>2. <code>is_even(number)</code> → returns <code>True</code> if the number is even, else <code>False</code> (hint: <code>%</code>)</p>
<p>3. <code>grade(score)</code> → 90+ gives <code>"A"</code>, 75+ gives <code>"B"</code>, 50+ gives <code>"C"</code>, below 50 gives <code>"F"</code></p>`,
        starter: `# 1. Convert Celsius to Fahrenheit: F = C * 9 / 5 + 32
def celsius_to_fahrenheit(celsius):
    return 0  # change this line


# 2. Return True if the number is even, otherwise False
def is_even(number):
    return False  # change this line


# 3. Return the grade for a score
#    90+ -> "A", 75+ -> "B", 50+ -> "C", below 50 -> "F"
def grade(score):
    return ""  # change this


# Try your functions
print(celsius_to_fahrenheit(100))
print(is_even(7))
print(grade(82))`,
        hint: "A number is even when number % 2 == 0, so you can write: return number % 2 == 0. For grade, use if score >= 90: return \"A\" and so on.",
        solution: `def celsius_to_fahrenheit(celsius):
    return celsius * 9 / 5 + 32


def is_even(number):
    return number % 2 == 0


def grade(score):
    if score >= 90:
        return "A"
    elif score >= 75:
        return "B"
    elif score >= 50:
        return "C"
    else:
        return "F"


print(celsius_to_fahrenheit(100))
print(is_even(7))
print(grade(82))`,
        check: `assert celsius_to_fahrenheit(0) == 32, "celsius_to_fahrenheit(0) should be 32."
assert celsius_to_fahrenheit(100) == 212, "celsius_to_fahrenheit(100) should be 212."
assert abs(celsius_to_fahrenheit(37) - 98.6) < 0.01, "celsius_to_fahrenheit(37) should be about 98.6."
assert is_even(4) == True, "is_even(4) should be True."
assert is_even(7) == False, "is_even(7) should be False."
assert is_even(0) == True, "is_even(0) should be True (0 is even!)."
grade_tests = [[95, "A"], [90, "A"], [82, "B"], [75, "B"], [60, "C"], [50, "C"], [49, "F"], [0, "F"]]
for grade_test in grade_tests:
    test_score = grade_test[0]
    expected_grade = grade_test[1]
    assert grade(test_score) == expected_grade, "grade(" + str(test_score) + ") should be '" + expected_grade + "' but your function gave '" + str(grade(test_score)) + "'"`,
      },
    ],
  },

  // -------------------------------------------------------------------
  // WORLD 2: NUMPY
  // -------------------------------------------------------------------
  {
    id: "numpy",
    title: "NumPy Mountains",
    color: "#3b82f6",
    description: "Super-fast number crunching. The engine under all of data science.",
    badge: { name: "Number Cruncher" },
    lessons: [
      {
        id: "np-1",
        title: "Arrays: Lists on Rocket Fuel",
        xp: 70,
        story: "Python lists are nice, but I need to process MILLIONS of numbers. My friend NumPy says it can do maths on a whole list in one go. No loops!",
        concept: `
<p><b>NumPy</b> is a library (extra tools someone else wrote). We bring it in with <code>import numpy as np</code>.</p>
<p>Its main tool is the <b>array</b>. Maths on an array happens to EVERY item at once:</p>
<pre><code>import numpy as np
prices = np.array([10, 20, 30])
prices * 2        # array([20, 40, 60])   no loop needed!
prices + 5        # array([15, 25, 35])</code></pre>
<p>Useful helpers:</p>
<pre><code>np.sum(prices)    # 60
np.mean(prices)   # 20.0  (average)
np.max(prices)    # 30
prices.shape      # (3,)  the size of the array
np.arange(0, 10, 2)   # array([0, 2, 4, 6, 8])</code></pre>
<p class="fun-fact">NumPy can be 50x faster than plain Python loops. Pandas, scikit-learn and even deep learning libraries are built on top of it.</p>`,
        example: `import numpy as np

prices = np.array([10, 20, 30])
print(prices * 2)
print(prices + 5)
print("Sum:", np.sum(prices))
print("Mean:", np.mean(prices))
print("Shape:", prices.shape)
print(np.arange(0, 10, 2))`,
        task: `
<p>1. <code>discounted</code> = every price with a 10% discount (multiply by 0.9). No loop!</p>
<p>2. <code>total_after_discount</code> = the sum of the discounted prices.</p>
<p>3. <code>average_price</code> = the mean of the ORIGINAL prices.</p>
<p>4. <code>number_of_items</code> = how many prices there are.</p>`,
        starter: `import numpy as np

prices = np.array([20, 35, 50, 15, 80])

# 1. Give a 10% discount on every price (multiply by 0.9)
discounted = None

# 2. Total of the discounted prices
total_after_discount = 0

# 3. Average of the ORIGINAL prices
average_price = 0

# 4. How many items are there?
number_of_items = 0

print(discounted)
print(total_after_discount, average_price, number_of_items)`,
        hint: "discounted = prices * 0.9. total_after_discount = np.sum(discounted). average_price = np.mean(prices). number_of_items = len(prices) or prices.shape[0].",
        solution: `import numpy as np

prices = np.array([20, 35, 50, 15, 80])

discounted = prices * 0.9
total_after_discount = np.sum(discounted)
average_price = np.mean(prices)
number_of_items = len(prices)

print(discounted)
print(total_after_discount, average_price, number_of_items)`,
        check: `import numpy as np
assert discounted is not None, "Fill in discounted = prices * 0.9"
assert isinstance(discounted, np.ndarray), "discounted should be a NumPy array. Try prices * 0.9"
assert np.allclose(discounted, [18, 31.5, 45, 13.5, 72]), "discounted is not right. Every price should be multiplied by 0.9"
assert abs(total_after_discount - 180) < 0.001, "total_after_discount should be 180. Try np.sum(discounted)"
assert abs(average_price - 40) < 0.001, "average_price should be the mean of the original prices: np.mean(prices)"
assert number_of_items == 5, "number_of_items should be 5. Try len(prices)"`,
      },
      {
        id: "np-2",
        title: "Slices, Masks & Grids",
        xp: 80,
        story: "I'm the weather robot now. I have a GRID of temperatures: cities in rows and days in columns. Help me pick out exactly the numbers I need!",
        concept: `
<p>Arrays can be 2D, like a table. Use <code>[row, column]</code> to pick items:</p>
<pre><code>grid = np.array([[1, 2, 3],
                 [4, 5, 6]])
grid[0]        # first row: [1, 2, 3]
grid[1, 2]     # row 1, column 2: 6
grid[:, 0]     # ALL rows, column 0: [1, 4]   (":" means "everything")
grid.shape     # (2, 3)  2 rows, 3 columns</code></pre>
<p><b>axis</b> tells NumPy which direction to calculate:</p>
<pre><code>grid.mean(axis=1)   # average of each ROW:    [2, 5]
grid.mean(axis=0)   # average of each COLUMN: [2.5, 3.5, 4.5]</code></pre>
<p>A <b>boolean mask</b> filters values with a condition:</p>
<pre><code>grid &gt; 3          # [[False, False, False], [True, True, True]]
grid[grid &gt; 3]    # array([4, 5, 6])</code></pre>
<p class="fun-fact">Images are just 2D (or 3D) arrays of numbers. When a computer "sees" a photo, it sees a NumPy grid!</p>`,
        example: `import numpy as np

grid = np.array([[1, 2, 3],
                 [4, 5, 6]])
print(grid.shape)
print(grid[0])
print(grid[1, 2])
print(grid[:, 0])
print(grid.mean(axis=1))
print(grid[grid > 3])`,
        task: `
<p>1. <code>first_city</code> = all temperatures of the first city (row 0).</p>
<p>2. <code>day2_all</code> = the day-2 temperature of every city (column 1).</p>
<p>3. <code>city_average</code> = the average temperature of each city.</p>
<p>4. <code>hot_days</code> = only the temperatures above 32 (boolean mask).</p>`,
        starter: `import numpy as np

# Temperatures of 3 cities (rows) over 3 days (columns)
temps = np.array([
    [30, 32, 35],   # Mumbai
    [28, 29, 31],   # Pune
    [33, 36, 38],   # Delhi
])

# 1. All temperatures of the first city (row 0)
first_city = None

# 2. Day 2 temperatures of ALL cities (column 1)
day2_all = None

# 3. Average temperature of each city (axis=1 means "along each row")
city_average = None

# 4. Only the temperatures above 32
hot_days = None

print(first_city)
print(day2_all)
print(city_average)
print(hot_days)`,
        hint: "first_city = temps[0]. day2_all = temps[:, 1]. city_average = temps.mean(axis=1). hot_days = temps[temps > 32].",
        solution: `import numpy as np

temps = np.array([
    [30, 32, 35],
    [28, 29, 31],
    [33, 36, 38],
])

first_city = temps[0]
day2_all = temps[:, 1]
city_average = temps.mean(axis=1)
hot_days = temps[temps > 32]

print(first_city)
print(day2_all)
print(city_average)
print(hot_days)`,
        check: `import numpy as np
assert first_city is not None, "Fill in first_city."
assert np.array_equal(first_city, [30, 32, 35]), "first_city should be temps[0] -> [30 32 35]"
assert day2_all is not None, "Fill in day2_all."
assert np.array_equal(day2_all, [32, 29, 36]), "day2_all should be column 1 of every row: temps[:, 1]"
assert city_average is not None, "Fill in city_average."
assert np.allclose(city_average, [97 / 3, 88 / 3, 107 / 3]), "city_average should be the mean of each row: temps.mean(axis=1)"
assert hot_days is not None, "Fill in hot_days."
assert np.array_equal(hot_days, [35, 33, 36, 38]), "hot_days should be temps[temps > 32] -> [35 33 36 38]"`,
      },
    ],
  },

  // -------------------------------------------------------------------
  // WORLD 3: PANDAS
  // -------------------------------------------------------------------
  {
    id: "pandas",
    title: "Pandas Plains",
    color: "#f59e0b",
    description: "Tables of data. Load, clean, filter and summarise like a data detective.",
    badge: { name: "Panda Tamer" },
    lessons: [
      {
        id: "pd-1",
        title: "DataFrames: Excel in Python",
        xp: 80,
        story: "The cricket club gave me a table of player stats. In data science, tables are called DataFrames, and the library is called Pandas (no real pandas were harmed).",
        concept: `
<p>A <b>DataFrame</b> is a table with rows and named columns. You can make one from a dictionary:</p>
<pre><code>import pandas as pd
df = pd.DataFrame({
    "name": ["A", "B", "C"],
    "runs": [40, 75, 20],
})</code></pre>
<p>Exploring a table:</p>
<pre><code>df.head()          # first 5 rows
df.shape           # (rows, columns)
df.describe()      # quick statistics of number columns
df["runs"]         # one column (called a Series)
df["runs"].sum()   # total of that column</code></pre>
<p>Make a new column from other columns (it works on every row at once, just like NumPy):</p>
<pre><code>df["runs_x2"] = df["runs"] * 2</code></pre>
<p>Find the row with the biggest value: <code>df["runs"].idxmax()</code> gives its row number, then <code>df.loc[row, "name"]</code> gets the name.</p>`,
        example: `import pandas as pd

df = pd.DataFrame({
    "name": ["A", "B", "C"],
    "runs": [40, 75, 20],
})
print(df)
print(df.shape)
print(df.describe())

df["runs_x2"] = df["runs"] * 2
print(df)

best_row = df["runs"].idxmax()
print("Best:", df.loc[best_row, "name"])`,
        task: `
<p>1. Add a column <code>"strike_rate"</code> = runs ÷ balls × 100.</p>
<p>2. <code>total_runs</code> = total runs of all players.</p>
<p>3. <code>best_player</code> = the name of the player with the most runs.</p>
<p>4. <code>fastest_scorer</code> = the name of the player with the highest strike rate.</p>`,
        starter: `import pandas as pd

players = pd.DataFrame({
    "name": ["Aarav", "Diya", "Kabir", "Meera", "Rohan"],
    "team": ["Mumbai", "Bengaluru", "Bengaluru", "Mumbai", "Delhi"],
    "runs": [450, 620, 510, 300, 410],
    "balls": [320, 470, 390, 190, 330],
})

# Look at the data first
print(players.head())
print(players.shape)

# 1. Add a new column "strike_rate" = runs / balls * 100


# 2. Total runs of all players
total_runs = 0

# 3. Name of the player with the most runs (hint: idxmax)
best_player = ""

# 4. Name of the player with the highest strike_rate
fastest_scorer = ""

print(players)
print(total_runs, best_player, fastest_scorer)`,
        hint: "players[\"strike_rate\"] = players[\"runs\"] / players[\"balls\"] * 100. total_runs = players[\"runs\"].sum(). best_player = players.loc[players[\"runs\"].idxmax(), \"name\"]",
        solution: `import pandas as pd

players = pd.DataFrame({
    "name": ["Aarav", "Diya", "Kabir", "Meera", "Rohan"],
    "team": ["Mumbai", "Bengaluru", "Bengaluru", "Mumbai", "Delhi"],
    "runs": [450, 620, 510, 300, 410],
    "balls": [320, 470, 390, 190, 330],
})

players["strike_rate"] = players["runs"] / players["balls"] * 100

total_runs = players["runs"].sum()

best_row = players["runs"].idxmax()
best_player = players.loc[best_row, "name"]

fastest_row = players["strike_rate"].idxmax()
fastest_scorer = players.loc[fastest_row, "name"]

print(players)
print(total_runs, best_player, fastest_scorer)`,
        check: `assert "strike_rate" in players.columns, "Add the column with players['strike_rate'] = ..."
expected_rates = players["runs"] / players["balls"] * 100
assert ((players["strike_rate"] - expected_rates).abs() < 0.01).all(), "strike_rate should be runs / balls * 100"
assert total_runs == 2290, "total_runs should be 2290. Try players['runs'].sum()"
assert best_player == "Diya", "best_player should be 'Diya'. You have: '" + str(best_player) + "'"
assert fastest_scorer == "Meera", "fastest_scorer should be 'Meera' (highest strike rate). You have: '" + str(fastest_scorer) + "'"`,
      },
      {
        id: "pd-2",
        title: "Data Detective: Filter & Group",
        xp: 90,
        story: "My chai stall has a week of orders. The big question: WHICH snack makes the most money? Put on your detective hat!",
        concept: `
<p><b>Filtering</b> keeps only the rows that match a condition:</p>
<pre><code>df[df["quantity"] &gt;= 3]                   # rows where quantity is 3 or more
df[df["item"] == "chai"]                   # only chai orders
df.sort_values("quantity", ascending=False)  # biggest first</code></pre>
<p><b>Grouping</b> answers questions like "total for EACH item":</p>
<pre><code>df.groupby("item")["quantity"].sum()</code></pre>
<p>This means: make a group for each item, take the quantity column, and add it up inside every group.</p>
<p>The result is a Series. <code>.idxmax()</code> on it gives the group name with the biggest value.</p>
<p class="fun-fact">"groupby + sum" is maybe the most used line in all of data analysis. Learn it once, use it forever.</p>`,
        example: `import pandas as pd

df = pd.DataFrame({
    "item": ["chai", "samosa", "chai", "samosa"],
    "quantity": [2, 5, 4, 1],
})
print(df[df["quantity"] >= 3])
print(df.sort_values("quantity", ascending=False))

totals = df.groupby("item")["quantity"].sum()
print(totals)
print("Most sold:", totals.idxmax())`,
        task: `
<p>1. <code>big_orders</code> = only the rows where quantity is 3 or more.</p>
<p>2. Add a column <code>"revenue"</code> = quantity × price.</p>
<p>3. <code>revenue_by_item</code> = total revenue for each item (groupby + sum).</p>
<p>4. <code>best_item</code> = the item that made the most money.</p>`,
        starter: `import pandas as pd

orders = pd.DataFrame({
    "day":      ["Mon", "Mon", "Tue", "Tue", "Wed", "Wed", "Thu", "Fri"],
    "item":     ["chai", "samosa", "chai", "vada pav", "samosa", "chai", "vada pav", "chai"],
    "quantity": [4, 2, 6, 3, 5, 1, 2, 8],
    "price":    [15, 20, 15, 25, 20, 15, 25, 15],
})

# 1. Rows where quantity is 3 or more
big_orders = None

# 2. New column "revenue" = quantity * price


# 3. Total revenue for each item
revenue_by_item = None

# 4. Which item made the most money?
best_item = ""

print(big_orders)
print(revenue_by_item)
print("Best item:", best_item)`,
        hint: "big_orders = orders[orders[\"quantity\"] >= 3]. orders[\"revenue\"] = orders[\"quantity\"] * orders[\"price\"]. revenue_by_item = orders.groupby(\"item\")[\"revenue\"].sum(). best_item = revenue_by_item.idxmax()",
        solution: `import pandas as pd

orders = pd.DataFrame({
    "day":      ["Mon", "Mon", "Tue", "Tue", "Wed", "Wed", "Thu", "Fri"],
    "item":     ["chai", "samosa", "chai", "vada pav", "samosa", "chai", "vada pav", "chai"],
    "quantity": [4, 2, 6, 3, 5, 1, 2, 8],
    "price":    [15, 20, 15, 25, 20, 15, 25, 15],
})

big_orders = orders[orders["quantity"] >= 3]

orders["revenue"] = orders["quantity"] * orders["price"]

revenue_by_item = orders.groupby("item")["revenue"].sum()

best_item = revenue_by_item.idxmax()

print(big_orders)
print(revenue_by_item)
print("Best item:", best_item)`,
        check: `assert big_orders is not None, "Fill in big_orders."
assert len(big_orders) == 5 and (big_orders["quantity"] >= 3).all(), "big_orders should keep only rows with quantity >= 3 (there are 5 of them)."
assert "revenue" in orders.columns, "Add the revenue column: orders['revenue'] = orders['quantity'] * orders['price']"
assert list(orders["revenue"]) == [60, 40, 90, 75, 100, 15, 50, 120], "revenue should be quantity * price for every row."
assert revenue_by_item is not None, "Fill in revenue_by_item using groupby."
assert revenue_by_item["chai"] == 285 and revenue_by_item["samosa"] == 140 and revenue_by_item["vada pav"] == 125, "revenue_by_item is not right. Try orders.groupby('item')['revenue'].sum()"
assert best_item == "chai", "best_item should be 'chai'. Try revenue_by_item.idxmax()"`,
      },
    ],
  },

  // -------------------------------------------------------------------
  // WORLD 4: VISUALIZATION
  // -------------------------------------------------------------------
  {
    id: "viz",
    title: "Chart Canyon",
    color: "#ec4899",
    description: "Turn boring numbers into pictures that tell a story.",
    badge: { name: "Chart Artist" },
    lessons: [
      {
        id: "viz-1",
        title: "Draw Your First Chart",
        xp: 80,
        story: "My boss doesn't read tables. My boss reads CHARTS. Let's draw my battery level for the whole week!",
        concept: `
<p><b>Matplotlib</b> draws charts. We usually import it as <code>plt</code>:</p>
<pre><code>import matplotlib.pyplot as plt

plt.plot(x, y)       # line chart (good for change over time)
plt.bar(x, y)        # bar chart  (good for comparing groups)
plt.scatter(x, y)    # dots       (good for seeing relationships)

plt.title("My chart")
plt.xlabel("What is on the x-axis")
plt.ylabel("What is on the y-axis")
plt.show()</code></pre>
<p>A chart without a title and labels is like a joke without a punchline. Always add them!</p>
<p class="fun-fact">Data scientists spend a LOT of time looking at charts before building any model. It's how you spot weird data.</p>`,
        example: `import matplotlib.pyplot as plt

months = [1, 2, 3, 4, 5]
chai_sold = [120, 150, 90, 200, 170]

plt.plot(months, chai_sold, marker="o", color="purple")
plt.title("Chai sold per month")
plt.xlabel("Month")
plt.ylabel("Cups")
plt.show()`,
        task: `
<p>1. Draw a <b>bar chart</b> of <code>battery</code> for each of the <code>days</code>.</p>
<p>2. Add a title, an x-axis label and a y-axis label.</p>`,
        starter: `import matplotlib.pyplot as plt

days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
battery = [90, 75, 60, 85, 40, 95, 70]

# 1. Draw a bar chart of battery for each day


# 2. Add a title and labels for both axes


plt.show()`,
        hint: "plt.bar(days, battery). Then plt.title(\"Bitto battery this week\"), plt.xlabel(\"Day\"), plt.ylabel(\"Battery %\")",
        solution: `import matplotlib.pyplot as plt

days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
battery = [90, 75, 60, 85, 40, 95, 70]

plt.bar(days, battery, color="orange")
plt.title("Bitto battery this week")
plt.xlabel("Day")
plt.ylabel("Battery %")
plt.show()`,
        check: `import matplotlib.pyplot as plt
assert len(plt.get_fignums()) > 0, "I can't see any chart. Use plt.bar(days, battery)."
chart_axes = plt.gcf().axes
assert len(chart_axes) > 0, "I can't see any chart. Use plt.bar(days, battery)."
first_axes = chart_axes[0]
assert len(first_axes.patches) == 7, "I expected 7 bars (one per day). Use plt.bar(days, battery)."
assert first_axes.get_title() != "", "Add a title: plt.title('Bitto battery this week')"
assert first_axes.get_xlabel() != "", "Add an x-axis label: plt.xlabel('Day')"
assert first_axes.get_ylabel() != "", "Add a y-axis label: plt.ylabel('Battery %')"`,
      },
    ],
  },

  // -------------------------------------------------------------------
  // WORLD 5: STATISTICS
  // -------------------------------------------------------------------
  {
    id: "stats",
    title: "Stats Station",
    color: "#8b5cf6",
    description: "The maths ideas behind ML: averages, spread and correlation.",
    badge: { name: "Stats Wizard" },
    lessons: [
      {
        id: "st-1",
        title: "Mean, Median & the Rich Boss",
        xp: 80,
        story: "The news says the 'average salary' at my office is ₹1 lakh! But everyone I know earns about ₹30k... Something fishy is going on. Let's investigate!",
        concept: `
<p><b>Mean</b> = add everything and divide by the count. <b>Median</b> = the middle value after sorting.</p>
<pre><code>np.mean([1, 2, 3, 100])     # 26.5  (pulled up by the 100!)
np.median([1, 2, 3, 100])   # 2.5   (doesn't care about the 100)</code></pre>
<p>One very big value (an <b>outlier</b>) can drag the mean far away. The median stays calm.</p>
<p><b>Standard deviation</b> tells how spread out the numbers are. Small std = numbers are close together. Big std = numbers are all over the place.</p>
<pre><code>np.std([10, 10, 10])   # 0.0  no spread at all
np.std([1, 50, 99])    # 40.0 lots of spread</code></pre>
<p class="fun-fact">If a billionaire walks into a chai stall, the AVERAGE customer becomes a millionaire. The median customer still just wants chai.</p>`,
        example: `import numpy as np

numbers = [1, 2, 3, 100]
print("Mean:", np.mean(numbers))
print("Median:", np.median(numbers))

print(np.std([10, 10, 10]))
print(np.std([1, 50, 99]))`,
        task: `
<p>1. <code>mean_salary</code> = the mean of <code>salaries</code>.</p>
<p>2. <code>median_salary</code> = the median.</p>
<p>3. <code>spread</code> = the standard deviation.</p>
<p>4. <code>better_measure</code> = <code>"mean"</code> or <code>"median"</code>: which one better describes a normal salary here?</p>`,
        starter: `import numpy as np

# Monthly salaries (thousand rupees) at Bitto's office.
# The last one is the boss!
salaries = np.array([25, 30, 28, 35, 32, 500])

# 1. Mean (average)
mean_salary = 0

# 2. Median (middle value)
median_salary = 0

# 3. Standard deviation
spread = 0

# 4. Which describes a normal salary better? "mean" or "median"
better_measure = ""

print("Mean:", mean_salary)
print("Median:", median_salary)
print("Std:", spread)
print("Better measure:", better_measure)`,
        hint: "np.mean(salaries), np.median(salaries), np.std(salaries). The boss's 500 is an outlier... which measure ignores outliers?",
        solution: `import numpy as np

salaries = np.array([25, 30, 28, 35, 32, 500])

mean_salary = np.mean(salaries)
median_salary = np.median(salaries)
spread = np.std(salaries)
better_measure = "median"

print("Mean:", mean_salary)
print("Median:", median_salary)
print("Std:", spread)
print("Better measure:", better_measure)`,
        check: `import numpy as np
assert abs(mean_salary - 650 / 6) < 0.01, "mean_salary should be np.mean(salaries), about 108.33"
assert abs(median_salary - 31) < 0.01, "median_salary should be np.median(salaries), which is 31"
spread_population = np.std(salaries)
spread_sample = np.std(salaries, ddof=1)
assert abs(spread - spread_population) < 0.01 or abs(spread - spread_sample) < 0.01, "spread should be the standard deviation: np.std(salaries)"
assert str(better_measure).strip().lower() == "median", "Look at the numbers again: is 108 or 31 closer to what most people earn?"`,
      },
      {
        id: "st-2",
        title: "Correlation: Best Friends in Data",
        xp: 90,
        story: "I noticed that students who study more get better marks, and students who scroll their phone more get... worse marks. Can we MEASURE this?",
        concept: `
<p><b>Correlation</b> is a number from <b>-1 to +1</b> that tells if two things move together:</p>
<p>• Close to <b>+1</b>: when one goes up, the other goes up (positive).<br>
• Close to <b>-1</b>: when one goes up, the other goes down (negative).<br>
• Close to <b>0</b>: no clear relationship.</p>
<pre><code>np.corrcoef(a, b)        # gives a 2x2 table
np.corrcoef(a, b)[0, 1]  # the number we want</code></pre>
<p>ML models love features that are strongly correlated with the thing we want to predict.</p>
<p class="fun-fact">Ice cream sales and sunburns are strongly correlated. Does ice cream cause sunburn? No! The sun causes both. <b>Correlation is not causation.</b></p>`,
        example: `import numpy as np

hours_sleep = np.array([4, 5, 6, 7, 8])
grumpiness = np.array([9, 8, 6, 4, 2])

print(np.corrcoef(hours_sleep, grumpiness))
print("Correlation:", np.corrcoef(hours_sleep, grumpiness)[0, 1])`,
        task: `
<p>1. <code>study_vs_score</code> = correlation between <code>study_hours</code> and <code>exam_scores</code>.</p>
<p>2. <code>phone_vs_score</code> = correlation between <code>phone_hours</code> and <code>exam_scores</code>.</p>
<p>3. Finish the function <code>describe(correlation)</code>: above 0.5 → <code>"positive"</code>, below -0.5 → <code>"negative"</code>, otherwise → <code>"none"</code>.</p>`,
        starter: `import numpy as np

study_hours = np.array([1, 2, 3, 4, 5, 6, 7, 8])
exam_scores = np.array([35, 42, 50, 55, 63, 70, 74, 85])
phone_hours = np.array([8, 7, 7, 5, 4, 3, 2, 1])

# 1. Correlation between study_hours and exam_scores
study_vs_score = 0

# 2. Correlation between phone_hours and exam_scores
phone_vs_score = 0

# 3. Describe a correlation in words
#    above 0.5 -> "positive", below -0.5 -> "negative", else -> "none"
def describe(correlation):
    return ""

study_relationship = describe(study_vs_score)
phone_relationship = describe(phone_vs_score)

print(study_vs_score, study_relationship)
print(phone_vs_score, phone_relationship)`,
        hint: "study_vs_score = np.corrcoef(study_hours, exam_scores)[0, 1]. In describe: if correlation > 0.5: return \"positive\", elif correlation < -0.5: return \"negative\", else: return \"none\"",
        solution: `import numpy as np

study_hours = np.array([1, 2, 3, 4, 5, 6, 7, 8])
exam_scores = np.array([35, 42, 50, 55, 63, 70, 74, 85])
phone_hours = np.array([8, 7, 7, 5, 4, 3, 2, 1])

study_vs_score = np.corrcoef(study_hours, exam_scores)[0, 1]
phone_vs_score = np.corrcoef(phone_hours, exam_scores)[0, 1]

def describe(correlation):
    if correlation > 0.5:
        return "positive"
    elif correlation < -0.5:
        return "negative"
    else:
        return "none"

study_relationship = describe(study_vs_score)
phone_relationship = describe(phone_vs_score)

print(study_vs_score, study_relationship)
print(phone_vs_score, phone_relationship)`,
        check: `import numpy as np
expected_study = np.corrcoef(study_hours, exam_scores)[0, 1]
expected_phone = np.corrcoef(phone_hours, exam_scores)[0, 1]
assert abs(study_vs_score - expected_study) < 0.001, "study_vs_score should be np.corrcoef(study_hours, exam_scores)[0, 1]"
assert abs(phone_vs_score - expected_phone) < 0.001, "phone_vs_score should be np.corrcoef(phone_hours, exam_scores)[0, 1]"
assert describe(0.9) == "positive", "describe(0.9) should be 'positive'"
assert describe(-0.8) == "negative", "describe(-0.8) should be 'negative'"
assert describe(0.1) == "none", "describe(0.1) should be 'none'"
assert describe(-0.3) == "none", "describe(-0.3) should be 'none'"
assert study_relationship == "positive" and phone_relationship == "negative", "Check your relationships: studying should be positive, phone should be negative."`,
      },
    ],
  },

  // -------------------------------------------------------------------
  // WORLD 6: MACHINE LEARNING
  // -------------------------------------------------------------------
  {
    id: "ml",
    title: "ML Jungle",
    color: "#ef4444",
    description: "Teach computers to learn from data: regression, classification and clustering.",
    badge: { name: "Model Maker" },
    lessons: [
      {
        id: "ml-1",
        title: "Your First Model (From Scratch!)",
        xp: 90,
        story: "On cold days I sell LOTS of chai. On hot days, not much. If I could PREDICT tomorrow's sales, I'd never waste milk again. Let's build my first ML model, by hand!",
        concept: `
<p><b>Machine Learning</b> = finding a pattern in data, then using it to predict new things.</p>
<p>The simplest model is a straight line: <code>y = m * x + b</code></p>
<p>• <code>m</code> (slope): how much y changes when x goes up by 1<br>
• <code>b</code> (intercept): the value of y when x is 0</p>
<p><b>Linear regression</b> finds the line that fits the data best. There is a formula for it:</p>
<pre><code>m = sum((x - x_mean) * (y - y_mean)) / sum((x - x_mean) ** 2)
b = y_mean - m * x_mean</code></pre>
<p>With NumPy arrays, <code>x - x_mean</code> works on every item at once, so these formulas are one line each!</p>
<p class="fun-fact">"Training a model" sounds fancy. Here it means: calculate two numbers. That's it. You're already an ML engineer.</p>`,
        example: `import numpy as np

# Tiny example: y is always 2 * x
x = np.array([1, 2, 3, 4])
y = np.array([2, 4, 6, 8])

x_mean = np.mean(x)
y_mean = np.mean(y)

m = np.sum((x - x_mean) * (y - y_mean)) / np.sum((x - x_mean) ** 2)
b = y_mean - m * x_mean
print("slope:", m, "intercept:", b)
print("prediction for x = 10:", m * 10 + b)`,
        task: `
<p>1. Calculate <code>slope</code> using the formula.</p>
<p>2. Calculate <code>intercept</code>.</p>
<p>3. Finish <code>predict_cups(temp)</code> so it returns <code>slope * temp + intercept</code>.</p>
<p>4. Predict the sales for a cold 5-degree day → <code>prediction_for_5</code>.</p>`,
        starter: `import numpy as np

# Data from Bitto's chai stall
temperature = np.array([10, 15, 20, 25, 30, 35])   # degrees Celsius
cups_sold = np.array([95, 82, 70, 55, 44, 30])     # cups of chai

x_mean = np.mean(temperature)
y_mean = np.mean(cups_sold)

# 1. slope = sum((x - x_mean) * (y - y_mean)) / sum((x - x_mean) ** 2)
slope = 0

# 2. intercept = y_mean - slope * x_mean
intercept = 0

# 3. The model
def predict_cups(temp):
    return 0

# 4. Predict cups for a cold 5-degree day
prediction_for_5 = predict_cups(5)

print("Slope:", slope)
print("Intercept:", intercept)
print("Prediction for 5 degrees:", prediction_for_5)`,
        hint: "slope = np.sum((temperature - x_mean) * (cups_sold - y_mean)) / np.sum((temperature - x_mean) ** 2). Inside predict_cups: return slope * temp + intercept",
        solution: `import numpy as np

temperature = np.array([10, 15, 20, 25, 30, 35])
cups_sold = np.array([95, 82, 70, 55, 44, 30])

x_mean = np.mean(temperature)
y_mean = np.mean(cups_sold)

slope = np.sum((temperature - x_mean) * (cups_sold - y_mean)) / np.sum((temperature - x_mean) ** 2)
intercept = y_mean - slope * x_mean

def predict_cups(temp):
    return slope * temp + intercept

prediction_for_5 = predict_cups(5)

print("Slope:", slope)
print("Intercept:", intercept)
print("Prediction for 5 degrees:", prediction_for_5)`,
        check: `import numpy as np
expected_line = np.polyfit(temperature, cups_sold, 1)
expected_slope = expected_line[0]
expected_intercept = expected_line[1]
assert abs(slope - expected_slope) < 0.001, "slope is not right. It should be about " + str(round(expected_slope, 3)) + ". Check the formula."
assert abs(intercept - expected_intercept) < 0.001, "intercept is not right. It should be y_mean - slope * x_mean."
assert abs(predict_cups(40) - (expected_slope * 40 + expected_intercept)) < 0.001, "predict_cups(temp) should return slope * temp + intercept"
assert abs(prediction_for_5 - (expected_slope * 5 + expected_intercept)) < 0.001, "prediction_for_5 should be predict_cups(5)"`,
      },
      {
        id: "ml-2",
        title: "Scikit-learn: Models in 3 Lines",
        xp: 100,
        story: "Writing formulas by hand is cool, but pros use <b>scikit-learn</b>, a toolbox with hundreds of ready-made models. Let's predict house prices like a real estate robot!",
        concept: `
<p>Every scikit-learn model follows the same 3 steps:</p>
<pre><code>model = LinearRegression()     # 1. create the model
model.fit(X, y)                # 2. train it on data
model.predict(new_X)           # 3. predict new things</code></pre>
<p><b>X</b> (capital) = the inputs (features). It must be <b>2D</b>: one row per example, one column per feature. That's why it looks like <code>[[600], [800], ...]</code>.<br>
<b>y</b> = the answers we want to predict.</p>
<p>How good is the model? <code>model.score(X, y)</code> gives <b>R²</b>: 1.0 is perfect, 0 means the model is useless.</p>
<p class="fun-fact">Learn this fit / predict pattern once, and you can use almost ANY model in scikit-learn: trees, forests, SVMs... same 3 lines!</p>`,
        example: `from sklearn.linear_model import LinearRegression

X = [[1], [2], [3], [4]]
y = [10, 20, 30, 40]

model = LinearRegression()
model.fit(X, y)

print(model.predict([[5]]))
print("slope:", model.coef_, "intercept:", model.intercept_)
print("R2:", model.score(X, y))`,
        task: `
<p>1. Create a <code>LinearRegression</code> model called <code>model</code>.</p>
<p>2. Train it on <code>sizes</code> and <code>prices</code>.</p>
<p>3. <code>predicted_price</code> = the predicted price of a 1400 sq ft house.</p>
<p>4. <code>r2_score</code> = the model's R² score on the data.</p>`,
        starter: `from sklearn.linear_model import LinearRegression
import numpy as np

# House size (square feet) and price (lakh rupees)
sizes = np.array([[600], [800], [1000], [1200], [1500], [1800], [2000]])
prices = np.array([30, 38, 47, 55, 68, 80, 90])

# 1. Create the model
model = None

# 2. Train (fit) the model on sizes and prices


# 3. Predict the price of a 1400 sq ft house (sklearn wants 2D: [[1400]])
predicted_price = 0

# 4. How good is the model? (model.score)
r2_score = 0

print("Predicted price:", predicted_price)
print("R2 score:", r2_score)`,
        hint: "model = LinearRegression(). model.fit(sizes, prices). predicted_price = model.predict([[1400]])[0]. r2_score = model.score(sizes, prices)",
        solution: `from sklearn.linear_model import LinearRegression
import numpy as np

sizes = np.array([[600], [800], [1000], [1200], [1500], [1800], [2000]])
prices = np.array([30, 38, 47, 55, 68, 80, 90])

model = LinearRegression()
model.fit(sizes, prices)

predicted_price = model.predict([[1400]])[0]
r2_score = model.score(sizes, prices)

print("Predicted price:", predicted_price)
print("R2 score:", r2_score)`,
        check: `import numpy as np
from sklearn.linear_model import LinearRegression
assert isinstance(model, LinearRegression), "model should be LinearRegression()"
assert hasattr(model, "coef_"), "The model is not trained yet. Call model.fit(sizes, prices)"
reference_model = LinearRegression()
reference_model.fit(sizes, prices)
expected_price = reference_model.predict([[1400]])[0]
student_price = float(np.ravel(predicted_price)[0])
assert abs(student_price - expected_price) < 0.01, "predicted_price should be model.predict([[1400]])[0], about " + str(round(expected_price, 2))
assert abs(r2_score - reference_model.score(sizes, prices)) < 0.0001, "r2_score should be model.score(sizes, prices)"`,
      },
      {
        id: "ml-3",
        title: "Flower Sorter: Classification",
        xp: 110,
        story: "I got a job at a flower shop but I can't tell the flowers apart! Luckily I have measurements of 150 flowers. Let's train a model to sort them... and test it fairly!",
        concept: `
<p><b>Regression</b> predicts a number (price, temperature). <b>Classification</b> predicts a category (spam / not spam, cat / dog, flower type).</p>
<p>Golden rule: <b>never test a model on the data it learned from</b>. That's like giving students the exam answers before the exam. So we split the data:</p>
<pre><code>X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42)</code></pre>
<p>80% to learn from, 20% kept secret for testing. <code>random_state</code> makes the random split the same every time.</p>
<p><b>K-Nearest Neighbours (KNN)</b> is a simple classifier: to label a new flower, look at the K most similar flowers you already know and take a vote.</p>
<p><b>Accuracy</b> = how many test predictions were correct (1.0 = 100%).</p>`,
        example: `from sklearn.neighbors import KNeighborsClassifier

# [weight in grams, is_smooth]  ->  0 = orange, 1 = apple
fruits = [[150, 0], [170, 0], [140, 1], [130, 1]]
labels = [0, 0, 1, 1]

model = KNeighborsClassifier(n_neighbors=3)
model.fit(fruits, labels)
print(model.predict([[160, 0], [135, 1]]))`,
        task: `
<p>1. Split <code>X</code> and <code>y</code>: 20% test, <code>random_state=42</code>.</p>
<p>2. Create <code>model</code> = a KNN classifier with 3 neighbours.</p>
<p>3. Train it on the <b>training</b> data only.</p>
<p>4. <code>predictions</code> = predictions for <code>X_test</code>. <code>accuracy</code> = accuracy on the test set.</p>`,
        starter: `from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import accuracy_score

# 150 flowers, 4 measurements each, 3 types of flower
X, y = load_iris(return_X_y=True)
print("Data shape:", X.shape)

# 1. Split: 80% for training, 20% for testing (random_state=42)
X_train, X_test, y_train, y_test = None, None, None, None

# 2. Create a KNN model that looks at the 3 nearest neighbours
model = None

# 3. Train it on the TRAINING data only


# 4. Predict the TEST flowers and measure accuracy
predictions = None
accuracy = 0

print("Accuracy:", accuracy)`,
        hint: "X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42). model = KNeighborsClassifier(n_neighbors=3). model.fit(X_train, y_train). predictions = model.predict(X_test). accuracy = accuracy_score(y_test, predictions)",
        solution: `from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import accuracy_score

X, y = load_iris(return_X_y=True)
print("Data shape:", X.shape)

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

model = KNeighborsClassifier(n_neighbors=3)
model.fit(X_train, y_train)

predictions = model.predict(X_test)
accuracy = accuracy_score(y_test, predictions)

print("Accuracy:", accuracy)`,
        check: `from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import accuracy_score
assert X_train is not None and X_test is not None, "Split the data with train_test_split."
assert X_train.shape == (120, 4) and X_test.shape == (30, 4), "Use test_size=0.2 so the test set has 30 flowers. You have " + str(len(X_test)) + "."
assert isinstance(model, KNeighborsClassifier), "model should be KNeighborsClassifier(n_neighbors=3)"
assert model.n_neighbors == 3, "Use n_neighbors=3"
assert hasattr(model, "classes_"), "Train the model with model.fit(X_train, y_train)"
assert predictions is not None and len(predictions) == 30, "predictions should be model.predict(X_test)"
assert abs(accuracy - accuracy_score(y_test, predictions)) < 0.0001, "accuracy should be accuracy_score(y_test, predictions)"
assert accuracy >= 0.9, "Accuracy is only " + str(accuracy) + ". Did you train on X_train and y_train?"`,
      },
      {
        id: "ml-4",
        title: "Find the Gangs: Clustering",
        xp: 110,
        story: "My shop has customers, but no labels this time. Nobody told me who is who. Can a model find natural GROUPS all by itself? (Spoiler: yes!)",
        concept: `
<p>So far we always had the answers (<code>y</code>). That's <b>supervised</b> learning.</p>
<p>In <b>unsupervised</b> learning there are no answers. The model finds structure by itself. <b>Clustering</b> puts similar items into groups.</p>
<p><b>K-Means</b> works like this:</p>
<p>1. Drop K random "centre" points.<br>
2. Every item joins its nearest centre.<br>
3. Move each centre to the middle of its group.<br>
4. Repeat until nothing changes.</p>
<pre><code>kmeans = KMeans(n_clusters=3, random_state=0, n_init=10)
labels = kmeans.fit_predict(data)   # a group number for each row</code></pre>
<p class="fun-fact">Shops use clustering to find customer types like "students on a budget" or "big spenders", then send each group different offers.</p>`,
        example: `import numpy as np
from sklearn.cluster import KMeans

points = np.array([[1, 1], [1, 2], [10, 10], [10, 11]])
kmeans = KMeans(n_clusters=2, random_state=0, n_init=10)
labels = kmeans.fit_predict(points)
print("Labels:", labels)
print("Centres:", kmeans.cluster_centers_)
print("Group sizes:", np.bincount(labels))`,
        task: `
<p>1. Create <code>kmeans</code> with 3 clusters (<code>random_state=0</code>, <code>n_init=10</code>).</p>
<p>2. <code>labels</code> = a cluster number for each customer (use <code>fit_predict</code>).</p>
<p>3. <code>cluster_sizes</code> = how many customers are in each cluster (<code>np.bincount</code>).</p>
<p>Then look at the colourful chart!</p>`,
        starter: `import numpy as np
from sklearn.cluster import KMeans
import matplotlib.pyplot as plt

# Customers: [age, money spent per month]
customers = np.array([
    [18, 200], [21, 250], [19, 220], [22, 180],
    [35, 900], [40, 950], [38, 1000], [36, 870],
    [60, 400], [65, 380], [62, 450], [58, 420],
])

# 1. Create KMeans with 3 clusters
kmeans = None

# 2. Fit it and get a cluster label for each customer
labels = None

# 3. How many customers are in each cluster?
cluster_sizes = None

print("Labels:", labels)
print("Cluster sizes:", cluster_sizes)

# See the groups!
plt.scatter(customers[:, 0], customers[:, 1], c=labels, s=100)
plt.xlabel("Age")
plt.ylabel("Money spent")
plt.title("Bitto's customer groups")
plt.show()`,
        hint: "kmeans = KMeans(n_clusters=3, random_state=0, n_init=10). labels = kmeans.fit_predict(customers). cluster_sizes = np.bincount(labels)",
        solution: `import numpy as np
from sklearn.cluster import KMeans
import matplotlib.pyplot as plt

customers = np.array([
    [18, 200], [21, 250], [19, 220], [22, 180],
    [35, 900], [40, 950], [38, 1000], [36, 870],
    [60, 400], [65, 380], [62, 450], [58, 420],
])

kmeans = KMeans(n_clusters=3, random_state=0, n_init=10)
labels = kmeans.fit_predict(customers)
cluster_sizes = np.bincount(labels)

print("Labels:", labels)
print("Cluster sizes:", cluster_sizes)

plt.scatter(customers[:, 0], customers[:, 1], c=labels, s=100)
plt.xlabel("Age")
plt.ylabel("Money spent")
plt.title("Bitto's customer groups")
plt.show()`,
        check: `from sklearn.cluster import KMeans
assert isinstance(kmeans, KMeans), "kmeans should be KMeans(n_clusters=3, random_state=0, n_init=10)"
assert kmeans.n_clusters == 3, "Use n_clusters=3"
assert labels is not None and len(labels) == 12, "labels should be kmeans.fit_predict(customers)"
assert labels[0] == labels[1] == labels[2] == labels[3], "The 4 young customers should be in the same group."
assert labels[4] == labels[5] == labels[6] == labels[7], "The 4 big spenders should be in the same group."
assert labels[8] == labels[9] == labels[10] == labels[11], "The 4 older customers should be in the same group."
assert cluster_sizes is not None and sorted(list(cluster_sizes)) == [4, 4, 4], "cluster_sizes should be np.bincount(labels) -> 4 in each group"`,
      },
    ],
  },

  // -------------------------------------------------------------------
  // WORLD 7: DEEP LEARNING
  // -------------------------------------------------------------------
  {
    id: "dl",
    title: "Deep Learning Galaxy",
    color: "#0ea5e9",
    description: "Build neurons and neural networks from scratch, the brains behind modern AI.",
    badge: { name: "Neural Ninja" },
    lessons: [
      {
        id: "dl-1",
        title: "One Brain Cell",
        xp: 120,
        story: "This is it. The final world. To become a real AI I need a BRAIN. Let's start with just one tiny brain cell, a <b>neuron</b>. It will decide if I should go out to play!",
        concept: `
<p>An artificial <b>neuron</b> does 3 simple things:</p>
<p>1. Multiply each input by a <b>weight</b> (how important that input is).<br>
2. Add them up and add a <b>bias</b>.<br>
3. Pass the result through an <b>activation function</b>.</p>
<pre><code>z = inputs[0]*weights[0] + inputs[1]*weights[1] + ... + bias
# NumPy shortcut for the multiply-and-add part:
z = np.dot(inputs, weights) + bias</code></pre>
<p>The <b>sigmoid</b> activation squashes any number into the range 0 to 1, so it works like a probability:</p>
<pre><code>sigmoid(z) = 1 / (1 + e^(-z))
# in Python: 1 / (1 + np.exp(-z))</code></pre>
<p>Big positive z → close to 1 (yes!). Big negative z → close to 0 (no!). z = 0 → exactly 0.5 (not sure).</p>
<p class="fun-fact">ChatGPT-like models have billions of these tiny neurons. Each one is just doing this simple maths!</p>`,
        example: `import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

print(sigmoid(0))     # 0.5
print(sigmoid(5))     # close to 1
print(sigmoid(-5))    # close to 0

print(np.dot([1, 2], [3, 4]))   # 1*3 + 2*4 = 11`,
        task: `
<p>1. Finish <code>sigmoid(z)</code>.</p>
<p>2. Calculate <code>z</code> = weighted sum of the inputs plus the bias.</p>
<p>3. <code>output</code> = sigmoid of z (already written for you).</p>
<p>4. <code>decision</code> = <code>"go out"</code> if output is above 0.5, otherwise <code>"stay home"</code>.</p>`,
        starter: `import numpy as np

# Bitto's brain cell decides: should I go out to play?
# inputs: [is_sunny, have_homework, friends_going]   (1 = yes, 0 = no)
inputs = np.array([1, 0, 1])

# How important each input is (negative = makes Bitto stay home)
weights = np.array([0.6, -0.9, 0.8])
bias = -0.5

# 1. Sigmoid squashes any number into 0..1 (use np.exp)
def sigmoid(z):
    return 0

# 2. Weighted sum plus bias (hint: np.dot)
z = 0

# 3. Activation
output = sigmoid(z)

# 4. Above 0.5 -> "go out", otherwise -> "stay home"
decision = ""

print("z =", z)
print("output =", output)
print("Decision:", decision)`,
        hint: "return 1 / (1 + np.exp(-z)). z = np.dot(inputs, weights) + bias. Then: if output > 0.5: decision = \"go out\" else: decision = \"stay home\"",
        solution: `import numpy as np

inputs = np.array([1, 0, 1])
weights = np.array([0.6, -0.9, 0.8])
bias = -0.5

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

z = np.dot(inputs, weights) + bias

output = sigmoid(z)

if output > 0.5:
    decision = "go out"
else:
    decision = "stay home"

print("z =", z)
print("output =", output)
print("Decision:", decision)`,
        check: `import numpy as np
assert abs(sigmoid(0) - 0.5) < 0.0001, "sigmoid(0) should be 0.5. Use: return 1 / (1 + np.exp(-z))"
assert sigmoid(10) > 0.99 and sigmoid(-10) < 0.01, "sigmoid of big numbers should be near 1, and of very negative numbers near 0."
assert abs(z - 0.9) < 0.0001, "z should be np.dot(inputs, weights) + bias = 0.9. You have: " + str(z)
assert abs(output - 1 / (1 + np.exp(-0.9))) < 0.0001, "output should be sigmoid(z)"
assert decision == "go out", "output is above 0.5, so decision should be 'go out'. You have: '" + str(decision) + "'"`,
      },
      {
        id: "dl-2",
        title: "Learning by Rolling Downhill",
        xp: 130,
        story: "I have a brain cell, but it doesn't LEARN anything yet. There's a secret rule hidden in some numbers. Let me find it by making guesses and fixing my mistakes, again and again!",
        concept: `
<p>How do neural networks learn? With <b>gradient descent</b>:</p>
<p>1. Make a prediction with the current weights.<br>
2. Measure how wrong it is with a <b>loss</b> (for example mean squared error).<br>
3. Calculate the <b>gradient</b>: which direction makes the loss bigger.<br>
4. Take a small step in the OPPOSITE direction.</p>
<pre><code>w = w - learning_rate * gradient_w
b = b - learning_rate * gradient_b</code></pre>
<p>Imagine you are on a foggy mountain and want to reach the valley. You can't see far, but you can feel the slope under your feet. So you keep stepping downhill. That's gradient descent!</p>
<p>The <b>learning rate</b> is the size of each step. Too big: you jump over the valley. Too small: it takes forever.</p>
<p class="fun-fact">Every big AI model, from image recognisers to chatbots, is trained with a fancier version of this exact loop.</p>`,
        example: `# Find the x that makes (x - 3) ** 2 smallest, by walking downhill
x = 0.0
learning_rate = 0.1

for step in range(30):
    gradient = 2 * (x - 3)          # slope of (x - 3) ** 2
    x = x - learning_rate * gradient
    if step % 5 == 0:
        print(f"step {step}: x = {x:.4f}")

print("Best x:", round(x, 3))`,
        task: `
<p>The data follows a secret rule <code>y = 2x + 1</code>. Help Bitto discover <code>w = 2</code> and <code>b = 1</code> by itself!</p>
<p>1. Fill in <code>gradient_b</code> (same as <code>gradient_w</code> but without the <code>* x</code>).</p>
<p>2. Update <code>w</code> and <code>b</code>: subtract learning rate × gradient.</p>
<p>Watch the loss go down as Bitto learns.</p>`,
        starter: `import numpy as np

# Secret rule Bitto must discover: y = 2x + 1
x = np.array([0, 1, 2, 3, 4, 5], dtype=float)
y = np.array([1, 3, 5, 7, 9, 11], dtype=float)

# Bitto starts by guessing zero
w = 0.0
b = 0.0
learning_rate = 0.05

for epoch in range(1000):
    # Step 1: predictions with the current w and b
    predictions = w * x + b

    # Step 2: how wrong are we? (mean squared error)
    errors = predictions - y
    loss = np.mean(errors ** 2)

    # Step 3: gradients (which way is uphill)
    gradient_w = np.mean(2 * errors * x)
    gradient_b = 0  # TODO: same as gradient_w but WITHOUT "* x"

    # Step 4: TODO take a small step downhill for w and for b
    w = w
    b = b

    if epoch % 200 == 0:
        print(f"epoch {epoch}: loss = {loss:.4f}, w = {w:.3f}, b = {b:.3f}")

print("Learned w:", round(w, 3))
print("Learned b:", round(b, 3))`,
        hint: "gradient_b = np.mean(2 * errors). Then w = w - learning_rate * gradient_w and b = b - learning_rate * gradient_b",
        solution: `import numpy as np

x = np.array([0, 1, 2, 3, 4, 5], dtype=float)
y = np.array([1, 3, 5, 7, 9, 11], dtype=float)

w = 0.0
b = 0.0
learning_rate = 0.05

for epoch in range(1000):
    predictions = w * x + b

    errors = predictions - y
    loss = np.mean(errors ** 2)

    gradient_w = np.mean(2 * errors * x)
    gradient_b = np.mean(2 * errors)

    w = w - learning_rate * gradient_w
    b = b - learning_rate * gradient_b

    if epoch % 200 == 0:
        print(f"epoch {epoch}: loss = {loss:.4f}, w = {w:.3f}, b = {b:.3f}")

print("Learned w:", round(w, 3))
print("Learned b:", round(b, 3))`,
        check: `assert "learning_rate" in __source__.split("for epoch")[1], "Use learning_rate inside the loop to update w and b."
assert abs(w - 2) < 0.01, "w should end up close to 2, but it is " + str(round(w, 3)) + ". Did you update w = w - learning_rate * gradient_w?"
assert abs(b - 1) < 0.01, "b should end up close to 1, but it is " + str(round(b, 3)) + ". Did you fill in gradient_b and update b?"`,
      },
      {
        id: "dl-3",
        title: "Your First Neural Network",
        xp: 150,
        story: "Final boss! The XOR puzzle: output 1 only when two inputs are DIFFERENT. One neuron alone can NEVER solve it (scientists proved this in 1969!). But a team of neurons... can. Let's build a neural network!",
        concept: `
<p>A <b>neural network</b> is layers of neurons connected together:</p>
<p>input (2 numbers) → <b>hidden layer</b> (4 neurons) → <b>output</b> (1 neuron)</p>
<p>With matrices we can run a whole layer in one line. <code>@</code> means matrix multiplication (many <code>np.dot</code>s at once):</p>
<pre><code>hidden = sigmoid(X @ W1 + b1)       # layer 1
output = sigmoid(hidden @ W2 + b2)  # layer 2</code></pre>
<p>This is called the <b>forward pass</b>. Then the <b>backward pass</b> (backpropagation) uses gradients to update every weight, exactly like the last lesson, just with more weights.</p>
<p>The hidden layer lets the network bend and combine simple decisions into complex ones. That's the magic of DEEP learning: more layers → more complex patterns.</p>
<p class="fun-fact">Next stop: <b>PyTorch</b> and <b>TensorFlow</b>. They do the backward pass for you automatically, run on GPUs, and power real AI. But now you know what happens inside!</p>`,
        example: `import numpy as np

X = np.array([[1, 2], [3, 4]])      # 2 examples, 2 features
W = np.array([[1, 0, 1], [0, 1, 1]])  # 2 inputs -> 3 neurons

print(X @ W)   # each row: the 3 neuron sums for one example
print((X @ W).shape)`,
        task: `
<p>The backward pass is already written. Your job is the <b>forward pass</b>:</p>
<p>1. <code>hidden</code> = sigmoid of <code>X @ W1 + b1</code></p>
<p>2. <code>output</code> = sigmoid of <code>hidden @ W2 + b2</code></p>
<p>3. After training, <code>predictions</code> = 1 where output is above 0.5, else 0 (as a flat array).</p>
<p>If you see the network predict <code>[0 1 1 0]</code>, you just built a brain.</p>`,
        starter: `import numpy as np

np.random.seed(1)

# XOR: output is 1 only when the two inputs are DIFFERENT
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]])
y = np.array([[0], [1], [1], [0]])

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

# Network: 2 inputs -> 4 hidden neurons -> 1 output
W1 = np.random.randn(2, 4)
b1 = np.zeros((1, 4))
W2 = np.random.randn(4, 1)
b2 = np.zeros((1, 1))
learning_rate = 1.0

for epoch in range(5000):
    # ---------- FORWARD PASS (your job!) ----------
    # 1. hidden layer: sigmoid of (X @ W1 + b1)
    hidden = None
    # 2. output layer: sigmoid of (hidden @ W2 + b2)
    output = None

    # ---------- BACKWARD PASS (already done for you) ----------
    output_error = output - y
    output_delta = output_error * output * (1 - output)
    hidden_delta = (output_delta @ W2.T) * hidden * (1 - hidden)

    W2 -= learning_rate * hidden.T @ output_delta
    b2 -= learning_rate * output_delta.sum(axis=0, keepdims=True)
    W1 -= learning_rate * X.T @ hidden_delta
    b1 -= learning_rate * hidden_delta.sum(axis=0, keepdims=True)

    if epoch % 1000 == 0:
        loss = np.mean(output_error ** 2)
        print(f"epoch {epoch}: loss = {loss:.4f}")

# 3. Turn outputs into 0 or 1 (above 0.5 -> 1), as a flat array
predictions = None

print("Raw outputs:", output.ravel().round(3))
print("Predictions:", predictions)`,
        hint: "hidden = sigmoid(X @ W1 + b1). output = sigmoid(hidden @ W2 + b2). predictions = (output > 0.5).astype(int).ravel()",
        solution: `import numpy as np

np.random.seed(1)

X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]])
y = np.array([[0], [1], [1], [0]])

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

W1 = np.random.randn(2, 4)
b1 = np.zeros((1, 4))
W2 = np.random.randn(4, 1)
b2 = np.zeros((1, 1))
learning_rate = 1.0

for epoch in range(5000):
    hidden = sigmoid(X @ W1 + b1)
    output = sigmoid(hidden @ W2 + b2)

    output_error = output - y
    output_delta = output_error * output * (1 - output)
    hidden_delta = (output_delta @ W2.T) * hidden * (1 - hidden)

    W2 -= learning_rate * hidden.T @ output_delta
    b2 -= learning_rate * output_delta.sum(axis=0, keepdims=True)
    W1 -= learning_rate * X.T @ hidden_delta
    b1 -= learning_rate * hidden_delta.sum(axis=0, keepdims=True)

    if epoch % 1000 == 0:
        loss = np.mean(output_error ** 2)
        print(f"epoch {epoch}: loss = {loss:.4f}")

predictions = (output > 0.5).astype(int).ravel()

print("Raw outputs:", output.ravel().round(3))
print("Predictions:", predictions)`,
        check: `import numpy as np
assert hidden is not None and np.shape(hidden) == (4, 4), "hidden should be sigmoid(X @ W1 + b1) with shape (4, 4)"
assert output is not None and np.shape(output) == (4, 1), "output should be sigmoid(hidden @ W2 + b2) with shape (4, 1)"
assert predictions is not None, "Fill in predictions: (output > 0.5).astype(int).ravel()"
assert list(np.ravel(predictions)) == [0, 1, 1, 0], "The network should predict [0 1 1 0]. You have: " + str(predictions)`,
      },
    ],
  },
];
