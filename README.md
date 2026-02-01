# Form_Modernization
Switching between classic view and modern view:
1.I used material ui for getting buttons
2.Used variable viewMode which i pass to child component(classic and modern) as prop
3.Value of viewMode is changed using SetViewMode variable
4.const[viewMode,setViewMode] = useState(''); Default is classic
------------------------------------------------------------------------------------------------------
React pattern used:
1.Container presentational component
2.Need to Know which tab index is active for that used activeIndex variable.
3. In this way code becomes more readable and parent have control over the.

----------------------------------------------------------------------------------------------------------------------------
Tab error Visual indicators:
1.Used mui Warningambericon which helps user to know which tab has error 

----------------------------------------------------------------------------------------------------------------------------------------
Edge cases:
Data Loss while switching the tab:
1. If user is filling the personal detail section in modern view and he/she switches to classic view. then if the form values is in local environment of child component then data will be loss.
2. Make form state present at parent component and pass the values as the props so that data loss doesn't takes place.
