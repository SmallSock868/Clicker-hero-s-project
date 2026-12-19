extends RefCounted

var stage = 1
var blade = 0
var gold = 0.0
var embers = 0
var hp = 30.0
var charge = 0.0
var forge = false
var cast = false
var power = 0
var bounty = 0

func boss():
	return stage % 10 == 0

func health():
	return 30 * pow(1.12, stage-1) * (5 if boss() else 1)

func damage():
	return 6 * pow(1.18, blade) * pow(1.35, blade/10) * (1+0.25*embers) * pow(1.22,power)

func price():
	return ceil(12 * pow(1.22, blade))

func buy():
	if gold >= price():
		gold -= price()
		blade += 1

func points():
	return (stage-1)/10 - power - bounty

func hit(amount):
	hp -= amount
	if hp <= 0:
		gold += ceil(6 * pow(1.095,stage-1) * (4 if boss() else 1) * pow(1.32,bounty))
		stage += 1
		hp = health()
		if forge:
			while gold >= price():
				buy()

func flare():
	if charge >= 10:
		charge = 0
		hit(8*damage())

func tick():
	charge = min(10,charge+0.1)
	if charge > 9.999:
		charge = 10
	if cast and boss():
		flare()
	hit(damage()*0.1)

func reward():
	return floor(pow((stage-1)/30.0,1.5))

func rekindle():
	if reward() >= 1:
		embers += int(reward())
		stage = 1
		hp = health()
		gold = 0
		blade = 0
		charge = 0
		power = 0
		bounty = 0
