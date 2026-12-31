# Simple-cycle gas turbine, 42 MW class. Station temperatures for colouring the model.
import cantera as ct, json
gas=ct.Solution('gri30.yaml'); air='O2:0.2095,N2:0.7808,AR:0.0097'; fuel='CH4:1'
T0,p0=288.15,101325; PR=19.0; ec,et=0.86,0.89; Tfire=1550.0
def expand(T,p,X,p2,eta,up):
    gas.TPX=T,p,X; h,s=gas.enthalpy_mass,gas.entropy_mass; gas.SPX=s,p2,X; hs=gas.enthalpy_mass
    gas.HPX=(h+(hs-h)/eta if up else h+(hs-h)*eta),p2,X; return gas.T,gas.enthalpy_mass-h
Tc=[T0]; w=0; n=14
for i in range(n):
    T,dh=expand(Tc[-1],p0*PR**(i/n),air,p0*PR**((i+1)/n),ec,True); Tc.append(T); w+=dh
p3=p0*PR
lo,hi=0.1,0.9
for _ in range(50):
    phi=(lo+hi)/2; gas.TP=Tc[-1],p3; gas.set_equivalence_ratio(phi,fuel,air); gas.equilibrate('HP')
    if gas.T>Tfire: hi=phi
    else: lo=phi
X=gas.mole_fraction_dict(); T4=gas.T; far=gas.stoich_air_fuel_ratio(fuel,air); far=phi/far
gas.TP=Tc[-1],p3; gas.set_equivalence_ratio(1.0,fuel,air); gas.equilibrate('HP'); Tflame=gas.T
Tt=[T4]; wt=0; m=6; pe=p0*1.03; p4=p3*0.96
for i in range(m):
    T,dh=expand(Tt[-1],p4*(pe/p4)**(i/m),X,p4*(pe/p4)**((i+1)/m),et,False); Tt.append(T); wt+=-dh
net=wt*(1+far)-w; flow=42e6/net
print('compressor K',[round(t) for t in Tc]); print('phi %.3f firing %.0f K, flame if burnt stoichiometric %.0f K'%(phi,T4,Tflame)); print('turbine K',[round(t) for t in Tt])
print('net %.0f kJ/kg air, air for 42 MW %.0f kg/s, efficiency %.1f %%'%(net/1e3,flow,100*net/(far*50.0e6)))
json.dump(dict(comp=[round(t) for t in Tc],fire=round(T4),turb=[round(t) for t in Tt]),open('src/cycle.json','w'))
