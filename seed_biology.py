from datetime import datetime


def seed_sslc_biology(cur, sslc_batch_id):
    title = "SSLC Second Term Examination — Biology (40 Marks)"
    cur.execute("SELECT id FROM exams WHERE title = ?", (title,))
    if cur.fetchone():
        return

    cur.execute(
        "INSERT INTO exams (title, subject, batch_id, duration_minutes, max_tab_switches, is_active, created_at) VALUES (?, 'Biology', ?, 105, 3, 1, ?)",
        (title, sslc_batch_id, datetime.now().isoformat(timespec="seconds")),
    )
    ex_id = cur.lastrowid

    cur.execute(
        "INSERT INTO exam_sections (exam_id, name, instructions, answer_any) VALUES (?, ?, ?, ?)",
        (ex_id, "Section A – Objective (1 Mark each)", "Answer all questions from 1 to 4.", None),
    )
    sec_a = cur.lastrowid

    cur.execute(
        "INSERT INTO exam_sections (exam_id, name, instructions, answer_any) VALUES (?, ?, ?, ?)",
        (ex_id, "Section B – Short Answer (2 Marks each)", "Answer questions 5 to 11. Questions 7, 9, and 11 have A/B choices.", None),
    )
    sec_b = cur.lastrowid

    cur.execute(
        "INSERT INTO exam_sections (exam_id, name, instructions, answer_any) VALUES (?, ?, ?, ?)",
        (ex_id, "Section C – Short Answer (3 Marks each)", "Answer questions 12 to 17. Question 17 has A/B choice.", None),
    )
    sec_c = cur.lastrowid

    cur.execute(
        "INSERT INTO exam_sections (exam_id, name, instructions, answer_any) VALUES (?, ?, ?, ?)",
        (ex_id, "Section D – Long Answer (4 Marks)", "Answer either 18.A or 18.B.", None),
    )
    sec_d = cur.lastrowid

    # (section_id, choice_group, qtype, marks, topic, question, op1, op2, op3, op4, answer, explanation)
    questions = [
        # SECTION A
        (sec_a, None, "mcq", 1, "Paths of Evolution",
         "1. Which of the following observations led Charles Darwin to propose the Theory of Natural Selection during his voyage on HMS Beagle?\nചാൾസ് ഡാർവിനെ പ്രകൃതിനിർദ്ധാരണ സിദ്ധാന്തം ആവിഷ്കരിക്കാൻ പ്രേരിപ്പിച്ച നിരീക്ഷണം ഏതാണ്?",
         "Inheritance of acquired characters in giraffes",
         "Variations in beak structure of Galápagos finches",
         "Sudden genetic mutations in evening primrose",
         "Use and disuse of organs in amphibians",
         "Variations in beak structure of Galápagos finches",
         "Darwin observed variations in beak structure among Galápagos finches adapted to different food sources."),

        (sec_a, None, "mcq", 1, "Behind Sensations",
         "2. During an emergency situation, a person's heartbeat increases, pupils dilate, and glycogen is converted into glucose. Which part of the Autonomous Nervous System triggers these responses?\nഅടിയന്തര സാഹചര്യങ്ങളിൽ ഹൃദയമിടിപ്പ് കൂടുകയും കൃഷ്ണമണി വികസിക്കുകയും ഗ്ലൈക്കോജൻ ഗ്ലൂക്കോസായി മാറുകയും ചെയ്യുന്നു. സ്വതന്ത്ര നാഡീവ്യവസ്ഥയുടെ ഏത് ഭാഗമാണ് ഇതിന് കാരണം?",
         "Parasympathetic nervous system",
         "Sympathetic nervous system",
         "Somatic nervous system",
         "Cerebellum",
         "Sympathetic nervous system",
         "The sympathetic nervous system prepares the body for emergency ('fight or flight') situations."),

        (sec_a, None, "mcq", 1, "Chemoreception in Organisms",
         "3. Assertion: Abscisic acid (ABA) helps plants to survive unfavourable environmental conditions.\nReason: Abscisic acid promotes cell division in shoot tips and delays leaf ageing.\nപ്രസ്താവന: അബ്സിസിക് ആസിഡ് (ABA) പ്രതികൂല സാഹചര്യങ്ങളെ അതിജീവിക്കാൻ സസ്യങ്ങളെ സഹായിക്കുന്നു.\nകാരണം: അബ്സിസിക് ആസിഡ് കാണ്ഡാഗ്രത്തിലെ കോശവിഭജനം ഉത്തേജിപ്പിക്കുകയും ഇലകളുടെ വാർദ്ധക്യം വൈകിപ്പിക്കുകയും ചെയ്യുന്നു.",
         "Both assertion and reason are true, and reason explains assertion.",
         "Both true, but reason does not explain assertion.",
         "Assertion is true, reason is false.",
         "Assertion is false, reason is true.",
         "Assertion is true, reason is false.",
         "ABA induces dormancy and stomatal closure in stress (Assertion true); promoting cell division & delaying ageing is Cytokinin (Reason false)."),

        (sec_a, None, "mcq", 1, "Immunity and Healthcare",
         "4. During phagocytosis, the vesicle containing the engulfed pathogen fuses with a lysosome to form a structure where enzymes destroy the pathogen. Identify this structure:\nഫാഗോസൈറ്റോസിസിൽ രോഗാണുവിനെ ഉൾക്കൊള്ളുന്ന സഞ്ചി ലൈസോസോമുമായി ചേർന്ന് രോഗാണുവിനെ നശിപ്പിക്കാൻ രൂപപ്പെടുന്ന ഘടന ഏത്?",
         "Phagosome", "Phagolysosome", "Pyrogen", "Fibrinogen",
         "Phagolysosome",
         "Phagosome + Lysosome = Phagolysosome."),

        # SECTION B
        (sec_b, None, "short", 2, "Paths of Evolution",
         "5. The forelimb of a human, the wing of a bat, and the flipper of a whale perform completely different functions, yet they share a similar internal bone structure.\n(a) What are such organs called? (1)\n(b) How do these structures serve as evidence for evolution? (1)\nമനുഷ്യന്റെ കൈ, വവ്വാലിന്റെ ചിറക്, തിമിംഗലത്തിന്റെ തുഴ എന്നിവ വ്യത്യസ്ത ധർമ്മങ്ങൾ നിർവ്വഹിക്കുന്നുവെങ്കിലും അവയുടെ ആന്തരിക അസ്ഥിഘടന സമാനമാണ്. (a) ഇത്തരം അവയവങ്ങളെ എന്ത് വിളിക്കുന്നു? (b) ഇവ പരിണാമത്തിന് തെളിവാകുന്നതെങ്ങനെ?",
         None, None, None, None, None,
         "(a) Homologous organs. (b) Similar internal anatomy indicates common ancestry with divergent adaptations."),

        (sec_b, None, "short", 2, "Behind Sensations",
         "6. A person accidentally touches a hot pan and immediately withdraws their hand even before feeling the pain.\n(a) Name this type of involuntary response and the pathway of impulses involved. (1)\n(b) Mention the roles of the sensory neuron and motor neuron in this pathway. (1)\nചൂടുള്ള പാത്രത്തിൽ അറിയാതെ തൊട്ടപ്പോൾ വേദന അറിയുന്നതിന് മുമ്പ് തന്നെ ഒരാൾ കൈ പിൻവലിച്ചു. (a) ഈ അനൈച്ഛിക പ്രതികരണത്തിന്റെയും ആവേഗപാതയുടെയും പേരെന്ത്? (b) ഇതിൽ സംവേദനാഡിയുടെയും പ്രേരകനാഡിയുടെയും ധർമ്മം എഴുതുക.",
         None, None, None, None, None,
         "(a) Reflex action; Reflex arc. (b) Sensory neuron carries impulses from receptor to spinal cord; Motor neuron carries impulses from spinal cord to effector muscle."),

        (sec_b, "Q7", "short", 2, "Behind Sensations",
         "7. A. Impulses travel only in one direction across a synapse.\n(a) Name the chemical substances secreted by the synaptic knob to transmit impulses across the synaptic cleft, and give one example. (1)\n(b) State two functions of a synapse in the nervous system. (1)\nസിനാപ്സിലൂടെ ആവേഗങ്ങൾ ഒരു ദിശയിലേക്ക് മാത്രമേ സഞ്ചരിക്കൂ. (a) സിനാപ്റ്റിക് നോബ് സ്രവിക്കുന്ന രാസവസ്തുക്കൾ ഏതെല്ലാം? ഒരു ഉദാഹരണം എഴുതുക. (b) സിനാപ്സിന്റെ രണ്ട് ധർമ്മങ്ങൾ എഴുതുക.",
         None, None, None, None, None,
         "(a) Neurotransmitters (e.g., Acetylcholine / Dopamine). (b) Controls direction & speed of impulses; filters weak/unwanted impulses."),

        (sec_b, "Q7", "short", 2, "Paths of Evolution",
         "7. B. Complete the missing stages (a) and (b) in the flowchart of human evolution and mention one characteristic feature of Homo erectus:\nAustralopithecus → (a) → Homo erectus → (b) → Homo sapiens\nമനുഷ്യപരിണാമത്തിന്റെ ഫ്ലോചാർട്ടിലെ വിട്ടുപോയ ഭാഗങ്ങൾ (a), (b) പൂരിപ്പിച്ച് ഹോമോ ഇറക്ടസിന്റെ ഒരു സവിശേഷത എഴുതുക.",
         None, None, None, None, None,
         "(a) Homo habilis, (b) Homo neanderthalensis. Homo erectus had thick chin, large teeth, and walked upright."),

        (sec_b, None, "short", 2, "Chemoreception in Organisms",
         "8. Flowering in many plants depends on the duration of day and night, mediated by a light-sensitive pigment.\n(a) Name this pigment and the plant part where it is synthesised. (1)\n(b) Briefly explain how this pigment triggers flowering in plants. (1)\nപല സസ്യങ്ങളിലും പൂവിടൽ പകലിന്റെയും രാത്രിയുടെയും ദൈർഘ്യത്തെ ആശ്രയിച്ചിരിക്കുന്നു. (a) ഇതിന് സഹായിക്കുന്ന വർണ്ണകത്തിന്റെ പേരും അത് നിർമ്മിക്കപ്പെടുന്ന സസ്യഭാഗവും എഴുതുക. (b) ഈ വർണ്ണകം പൂവിടലിനെ എങ്ങനെ പ്രേരിപ്പിക്കുന്നു?",
         None, None, None, None, None,
         "(a) Phytochrome; synthesised in leaves. (b) Perceives day/night length and triggers florigen transport to shoot apical meristem."),

        (sec_b, "Q9", "short", 2, "Chemoreception in Organisms",
         "9. A. When sunlight falls on a potted plant from only one side, the stem bends towards the light.\n(a) Name the plant hormone responsible for this movement and state which side of the stem it accumulates on. (1)\n(b) How does this hormone bring about cellular changes inside the target cells? (1)\nഒരു വശത്തുനിന്ന് മാത്രം സൂര്യപ്രകാശം ലഭിക്കുമ്പോൾ ചെടിയുടെ കാണ്ഡം പ്രകാശത്തിന് നേരെ വളയുന്നു. (a) ഇതിന് കാരണമായ സസ്യഹോർമോൺ ഏതാണ്? ഇത് കാണ്ഡത്തിന്റെ ഏത് വശത്താണ് അടിഞ്ഞുകൂടുന്നത്? (b) ലക്ഷ്യകോശങ്ങളിൽ ഈ ഹോർമോൺ എങ്ങനെയാണ് മാറ്റങ്ങൾ വരുത്തുന്നത്?",
         None, None, None, None, None,
         "(a) Auxin; accumulates on the shaded side. (b) Stimulates cell elongation on the shaded side, causing bending toward light."),

        (sec_b, "Q9", "short", 2, "Chemoreception in Organisms",
         "9. B. Farmers use synthetic plant hormones to improve agricultural yield. Name any two synthetic plant hormones and state one agricultural use of each.\nകാർഷിക വിളവ് വർദ്ധിപ്പിക്കാൻ കർഷകർ കൃത്രിമ സസ്യഹോർമോണുകൾ ഉപയോഗിക്കുന്നു. ഏതെങ്കിലും രണ്ട് കൃത്രിമ സസ്യഹോർമോണുകളുടെ പേരും അവയുടെ ഓരോ ഉപയോഗവും എഴുതുക.",
         None, None, None, None, None,
         "1. NAA / IBA (synthetic auxins): rooting in stem cuttings / preventing premature fruit drop. 2. 2,4-D: weedicide. 3. Ethephon: fruit ripening."),

        (sec_b, None, "short", 2, "Immunity and Healthcare",
         "10. When a person gets a minor wound, the area becomes red, warm, and swollen; sometimes the body temperature also rises (fever).\n(a) Why does the inflamed area become red and warm? (1)\n(b) Name the chemical substances released by white blood cells that trigger fever, and state one advantage of this rise in body temperature. (1)\nമുറിവുണ്ടാകുന്ന ഭാഗം ചുവക്കുകയും ചൂടാകുകയും വീങ്ങുകയും ചെയ്യാറുണ്ട്; ചിലപ്പോൾ പനിയും ഉണ്ടാകുന്നു. (a) മുറിവേറ്റ ഭാഗം ചുവക്കാനും ചൂടാകാനും കാരണമെന്ത്? (b) പനിക്ക് കാരണമാകുന്ന ശ്വേതരക്താണുക്കൾ ഉല്പാദിപ്പിക്കുന്ന രാസവസ്തുക്കൾ ഏവ? ശരീരതാപനില ഉയരുന്നതിന്റെ ഒരു ഗുണം എഴുതുക.",
         None, None, None, None, None,
         "(a) Dilation of blood vessels (increased blood flow) due to histamine/prostaglandins. (b) Pyrogens; slows pathogen multiplication and boosts phagocytosis."),

        (sec_b, "Q11", "short", 2, "Immunity and Healthcare",
         "11. A. Complete the missing steps (a) and (b) in the blood clotting mechanism:\nDamaged tissues & platelets → (a) → Converts Prothrombin to Thrombin → Converts (b) to Fibrin → Blood clot\nരക്തം കട്ടപിടിക്കുന്ന പ്രക്രിയയിലെ വിട്ടുപോയ ഭാഗങ്ങൾ (a), (b) പൂരിപ്പിക്കുക.",
         None, None, None, None, None,
         "(a) Thromboplastin (with Ca2+ and Vitamin K), (b) Fibrinogen."),

        (sec_b, "Q11", "short", 2, "Immunity and Healthcare",
         "11. B. Classify the following into Natural Passive Immunity and Artificial Active Immunity, and briefly justify your classification:\n(i) Antibodies received by a newborn baby through breast milk.\n(ii) Immunity developed in a child after receiving the polio vaccine.\nമുകളിൽ നൽകിയിട്ടുള്ളവയെ സ്വാഭാവിക നിഷ്ക്രിയ പ്രതിരോധം, കൃത്രിമ സക്രിയ പ്രതിരോധം എന്നിങ്ങനെ തരംതിരിച്ച് സാധൂകരിക്കുക.",
         None, None, None, None, None,
         "(i) Natural Passive Immunity (ready-made antibodies transferred naturally). (ii) Artificial Active Immunity (body produces own antibodies against vaccine)."),

        # SECTION C
        (sec_c, None, "short", 3, "Paths of Evolution",
         "12. According to Darwin's Theory of Natural Selection, organisms produce more offspring than the environment can support.\n(a) What happens as a result of this overproduction? (1)\n(b) Which individuals survive in this process, and how does this eventually lead to the formation of a new species? (2)\nഡാർവിന്റെ പ്രകൃതിനിർദ്ധാരണ സിദ്ധാന്തപ്രകാരം ജീവികൾ പരിസ്ഥിതിക്ക് താങ്ങാനാവുന്നതിലും കൂടുതൽ സന്താനങ്ങളെ ഉല്പാദിപ്പിക്കുന്നു. (a) ഈ അമിതോല്പാദനത്തിന്റെ ഫലമെന്താണ്? (b) ഇതിൽ ഏത് ജീവികളാണ് അതിജീവിക്കുന്നത്? ഇത് പുതിയ ജീവിവർഗ്ഗങ്ങളുടെ രൂപീകരണത്തിലേക്ക് നയിക്കുന്നതെങ്ങനെ?",
         None, None, None, None, None,
         "(a) Struggle for existence. (b) Individuals with favourable variations survive, reproduce, and pass variations over generations forming new species."),

        (sec_c, None, "short", 3, "Behind Sensations",
         "13. A person finds it difficult to see objects clearly in dim light at night, though their daytime colour vision is normal.\n(a) Identify the eye disorder and the vitamin deficiency responsible for it. (1)\n(b) Name the photoreceptor cells and the visual pigment affected in this condition. (1)\n(c) How do these photoreceptor cells differ in function from cone cells? (1)\nപകൽ കാഴ്ച സാധാരണമാണെങ്കിലും രാത്രിയിൽ മങ്ങിയ വെളിച്ചത്തിൽ വസ്തുക്കളെ വ്യക്തമായി കാണാൻ ഒരാൾക്ക് പ്രയാസമുണ്ട്. (a) ഈ നേത്രരോഗവും ഇതിന് കാരണമായ വിറ്റാമിൻ കുറവും തിരിച്ചറിയുക. (b) ഇതിൽ ബാധിക്കപ്പെടുന്ന പ്രകാശഗ്രാഹികോശങ്ങളും വർണ്ണകവും ഏവ? (c) ഈ കോശങ്ങൾ കോൺ കോശങ്ങളിൽ നിന്ന് ധർമ്മത്തിൽ എങ്ങനെ വ്യത്യാസപ്പെട്ടിരിക്കുന്നു?",
         None, None, None, None, None,
         "(a) Night blindness; Vitamin A deficiency. (b) Rod cells; Rhodopsin. (c) Rod cells enable dim-light vision; Cone cells enable bright-light and colour vision."),

        (sec_c, None, "short", 3, "Behind Sensations",
         "14. The human ear serves both hearing and maintaining body balance.\n(a) Name the coiled, snail-like structure in the inner ear responsible for hearing and the sensory organ located inside it. (1)\n(b) Which parts of the inner ear help in maintaining body equilibrium? (1)\n(c) State the function of the Eustachian tube. (1)\nമനുഷ്യന്റെ ചെവി കേൾവിക്കും ശരീരതുലനനില പാലിക്കാനും സഹായിക്കുന്നു. (a) ആന്തരകർണ്ണത്തിൽ കേൾവിക്ക് സഹായിക്കുന്ന ഒച്ചിന്റെ ആകൃതിയിലുള്ള ഭാഗവും അതിനുള്ളിലെ സംവേദനാവയവവും ഏവ? (b) ശരീരതുലനനില പാലിക്കാൻ സഹായിക്കുന്ന ആന്തരകർണ്ണ ഭാഗങ്ങൾ ഏതെല്ലാം? (c) യൂസ്റ്റേഷ്യൻ നാളിയുടെ ധർമ്മം എന്ത്?",
         None, None, None, None, None,
         "(a) Cochlea; Organ of Corti. (b) Semicircular canals and Vestibule (utricle & saccule). (c) Balances air pressure on both sides of the tympanum."),

        (sec_c, None, "short", 3, "Chemoreception in Organisms",
         "15. The Islets of Langerhans in the pancreas maintain blood glucose levels within the normal range.\n(a) Name the two types of cells in the Islets of Langerhans and the hormone produced by each. (1)\n(b) Explain how these two hormones act antagonistically when blood glucose rises above normal and when it falls below normal. (1.5)\n(c) Name the condition caused by the deficiency or improper functioning of insulin. (0.5)\nആഗ്നേയഗ്രന്ഥിയിലെ ഐലറ്റ്സ് ഓഫ് ലാംഗർഹാൻസ് രക്തത്തിലെ ഗ്ലൂക്കോസിന്റെ അളവ് നിയന്ത്രിക്കുന്നു. (a) ഇതിലെ രണ്ട് തരം കോശങ്ങളും അവ ഉല്പാദിപ്പിക്കുന്ന ഹോർമോണുകളും എഴുതുക. (b) രക്തത്തിലെ ഗ്ലൂക്കോസ് കൂടുമ്പോഴും കുറയുമ്പോഴും ഈ ഹോർമോണുകൾ പ്രവർത്തിക്കുന്ന വിധം വിശദമാക്കുക. (c) ഇൻസുലിന്റെ കുറവ് മൂലമുണ്ടാകുന്ന രോഗാവസ്ഥ ഏത്?",
         None, None, None, None, None,
         "(a) Alpha cells -> Glucagon; Beta cells -> Insulin. (b) Insulin lowers glucose (glycogenesis); Glucagon raises glucose (glycogenolysis). (c) Diabetes mellitus."),

        (sec_c, None, "short", 3, "Chemoreception in Organisms",
         "16. Complete the table comparing the cells and hormones of the Thyroid and Parathyroid glands:\nതൈറോയ്ഡ്, പാരാതൈറോയ്ഡ് ഗ്രന്ഥികളുമായി ബന്ധപ്പെട്ട പട്ടിക പൂർത്തിയാക്കുക:\n• Thyroid — Follicular cells | Hormone: (a) | Function: Regulates metabolism and body growth\n• Thyroid — Parafollicular cells | Hormone: Calcitonin | Function: (b)\n• Parathyroid gland | Hormone: (c) | Function: Increases blood calcium level when it drops",
         None, None, None, None, None,
         "(a) Thyroxine, (b) Lowers blood calcium level when it rises, (c) Parathormone."),

        (sec_c, "Q17", "short", 3, "Immunity and Healthcare",
         "17. A. Specific immunity is mediated mainly by two types of lymphocytes.\n(a) Name these two types of lymphocytes and state where each matures. (1)\n(b) Explain how each type of lymphocyte destroys pathogens or infected cells. (2)\nസവിശേഷ പ്രതിരോധം പ്രധാനമായും രണ്ട് തരം ലിംഫോസൈറ്റുകളിലൂടെയാണ് നടക്കുന്നത്. (a) ഈ രണ്ട് തരം ലിംഫോസൈറ്റുകളുടെ പേരും അവ പക്വത പ്രാപിക്കുന്ന സ്ഥലവും എഴുതുക. (b) ഓരോന്നും രോഗാണുക്കളെയോ രോഗബാധിത കോശങ്ങളെയോ നശിപ്പിക്കുന്ന വിധം വിശദമാക്കുക.",
         None, None, None, None, None,
         "(a) B-lymphocytes (bone marrow), T-lymphocytes (thymus). (b) B-cells produce antibodies; T-cells directly destroy infected/cancer cells and activate other immune cells."),

        (sec_c, "Q17", "short", 3, "Immunity and Healthcare",
         "17. B. Vaccines provide long-term protection against infectious diseases.\n(a) Explain the mechanism by which a vaccine induces immunity in the human body. (1.5)\n(b) Name any three types of modern vaccines used in healthcare. (1.5)\nവാക്സിനുകൾ സാംക്രമിക രോഗങ്ങളിൽ നിന്ന് ദീർഘകാല സംരക്ഷണം നൽകുന്നു. (a) വാക്സിനുകൾ ശരീരത്തിൽ പ്രതിരോധശേഷി ഉണ്ടാക്കുന്ന പ്രക്രിയ വിശദമാക്കുക. (b) ആരോഗ്യരംഗത്ത് ഉപയോഗിക്കുന്ന ഏതെങ്കിലും മൂന്ന് തരം വാക്സിനുകളുടെ പേരെഴുതുക.",
         None, None, None, None, None,
         "(a) Weakened/killed pathogens or antigens stimulate antibody production and memory cells. (b) mRNA vaccines, Toxoids, Subunit/Recombinant vaccines."),

        # SECTION D
        (sec_d, "Q18", "long", 4, "Behind Sensations",
         "18. A. Analyse the following four clinical observations of patients who suffered minor injuries to different parts of the human brain:\n• Patient P: Lost the ability to maintain body balance and coordinate muscular movements while walking.\n• Patient Q: Showed sudden irregularities in breathing rate and heartbeat.\n• Patient R: Experienced loss of memory, reasoning, and voluntary control.\n• Patient S: Could not regulate body temperature, hunger, and thirst properly.\n(a) Identify the specific part of the brain affected in each patient (P, Q, R, and S). (2)\n(b) Name the protective three-layered membrane covering the brain and the fluid present within it. (1)\n(c) State one function of the Thalamus. (1)",
         None, None, None, None, None,
         "(a) P: Cerebellum, Q: Medulla oblongata, R: Cerebrum, S: Hypothalamus. (b) Meninges; Cerebrospinal fluid (CSF). (c) Relays sensory impulses to the cerebrum."),

        (sec_d, "Q18", "long", 4, "Chemoreception in Organisms",
         "18. B. The Pituitary gland and Adrenal gland play vital roles in human growth and emergency responses.\n(a) Name the hormone secreted by the anterior pituitary that regulates body growth. Distinguish between Gigantism and Acromegaly based on when excess secretion occurs. (2)\n(b) Name the emergency hormone secreted by the adrenal medulla and state two physiological changes it produces in the body. (1)\n(c) Which gland secretes Melatonin, and what is its role in the human body? (1)",
         None, None, None, None, None,
         "(a) Somatotropin (Growth Hormone); Gigantism in childhood, Acromegaly in adulthood. (b) Epinephrine/Adrenaline; increases heart rate & blood pressure. (c) Pineal gland; regulates sleep-wake (circadian) rhythm."),
    ]

    for sec_id, cg, qtype, marks, topic, qtext, o1, o2, o3, o4, ans, exp in questions:
        cur.execute(
            """INSERT INTO questions (question, op1, op2, op3, op4, answer, qtype, marks, subject, topic, image_url, explanation)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Biology', ?, '', ?)""",
            (qtext, o1, o2, o3, o4, ans, qtype, marks, topic, exp),
        )
        qid = cur.lastrowid
        cur.execute(
            "INSERT INTO exam_questions (exam_id, question_id, section_id, choice_group) VALUES (?, ?, ?, ?)",
            (ex_id, qid, sec_id, cg),
        )

