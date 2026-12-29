# Build g11/sivi-l08/index.html from the template, the task file (l08.json from l05.py), the word cards and the checks.
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sivi-l01', 'build')); import sivi_front
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'l08_template.html')).read()
L = json.load(open('/home/claude/sivi_build/l08.json'))
terms = [
 ('🖼️', 'Pixel', 'One dot of a picture. Here: 1 = lit, 0 = dark; 36 pixels make a 6 × 6 sign.', 'pixel row * 6 + col'),
 ('⚖️', 'Weight', 'How much one input counts, and in which direction: positive votes left, negative votes right.', 'one weight per pixel'),
 ('➕', 'Weighted sum (score)', 'Each input times its weight, all added up.', 'score > 0 → left'),
 ('🏷️', 'Label', 'The right answer stored with an example.', "'left' or 'right'"),
 ('🎓', 'Training', 'Adjusting the weights from labelled examples until the guesses are right.', 'perceptron rule, 5 passes'),
 ('🧪', 'Test set', 'Examples kept back and never used for training, to check the model honestly.', 'test_examples()'),
 ('🎯', 'Accuracy', 'The fraction of examples the model gets right, often as a percentage.', '38 of 40 = 95%'),
 ('⚠️', 'Bias in data', 'When the examples leave something out, the model fails on it.', 'trained on top arrows only'),
]
cards = ''.join(f'<div class="term"><div class="ti">{i}</div><div><b>{n}</b><p>{d}</p><span>In Sivi: {e}</span></div></div>' for i, n, d, e in terms)
checks = [
 ('Pixel number 20 of a 6 × 6 picture: which row and column is it in (counting from 0)?', 'row = 20 // 6 = 3, column = 20 % 6 = 2: the fourth row, third column.'),
 ('The weights are +1 for the left three columns and −1 for the right three. A picture has 7 lit pixels on the left side and 4 on the right. Score? What does Sivi say?', 'score = 7 × (+1) + 4 × (−1) = 3 > 0, so Sivi says left.'),
 ('A model gets 40 of 40 training signs right but 30 of 40 test signs. What are the two accuracies, and which one tells you how good the model is?', 'Training 100%, test 75%. The test score: the model never saw those signs, so it is an honest measure. The training score flatters it.'),
 ('In the perceptron rule, what happens to the weights when the guess is right?', 'Nothing. Only mistakes change the weights: add the pixels for a missed left sign, subtract them for a missed right sign.'),
 ('A face-analysis program was judged on photos that were more than 77% male and 83% white. Why could its high score be misleading?', 'The test photos left out many people. A model can look accurate on the people it was tested on and still fail badly on others: Gender Shades (2018) found error rates up to 34.7% for dark-skinned women against at most 0.8% for light-skinned men.'),
 ('In 1958 a newspaper said the perceptron would "walk, talk, see, write, reproduce itself and be conscious of its existence". What did it actually do?', 'It learned from examples to sort patterns into two groups, such as cards marked on the left or the right. Judge a machine by testing it, not by the headlines.'),
]
ck = ''.join(f'<li>{q}<details><summary>Answer</summary><p>{a}</p></details></li>' for q, a in checks)
t = t.replace('SIVI_SVG', sivi_front.svg(False, 300)).replace('STA_SVG', sivi_front.svg(True, 360)).replace('TERMS', cards).replace('CHECKS', ck).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False))
open(os.path.join(here, '..', 'index.html'), 'w').write(t); print('built', len(t))
