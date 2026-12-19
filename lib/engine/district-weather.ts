const seasons:Record<string,number[]>={
 Bengaluru:[4,5,6,7,8,9],Mumbai:[5,6,7,8],Hyderabad:[5,6,7,8],Chennai:[9,10,11],
 Kochi:[5,6,7,8,9],Kolkata:[5,6,7,8],Pune:[5,6,7,8],'Delhi NCR':[6,7],
 London:[0,1,9,10,11],Lagos:[4,5,6,8,9],'Marina Bay':[0,10,11],'New York':[3,4,9]
}
export const rainyMonth=(city:string,month:number)=>!!seasons[city]?.includes(month%12)
