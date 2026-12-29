export const additions=[
 ['Workplace handbook','Northlight Studio','How many remote days can I take?',[
 ['Remote days','Staff at Northlight Studio can take up to three remote days per week. Agree on the days with your team lead before Monday.'],
 ['Equipment','Studio laptops must be returned within five working days of leaving the team.']]],
 ['Rental agreement','Maple House','When is rent due?',[
 ['Monthly rent','Rent is due on the first day of each month at Maple House. A receipt is sent to the tenant by email.'],
 ['Repairs','Report a repair through the building portal. The property manager will acknowledge the request within two working days.']]],
 ['Shop returns','Field & Finch','How long do I have to return an item?',[
 ['Return window','You have 30 days from delivery to return an unused item with its receipt. Custom orders are excluded.'],
 ['Refunds','Refunds go to the original payment method within seven working days of inspection.']]],
 ['Travel guide','Coastline Rail','Can I bring a bicycle on the train?',[
 ['Bicycles','You can bring one bicycle on the train with a reserved cycle space. Folding bicycles in a bag do not need a reservation.'],
 ['Ticket changes','A flexible ticket can be changed up to 30 minutes before departure.']]],
 ['Sports club','Orchard Courts','When do the tennis courts close?',[
 ['Tennis courts','The tennis courts close at 9 pm on weekdays and 7 pm on weekends.'],
 ['Guest passes','Members can bring two guests per visit. Each guest must check in at reception.']]],
 ['Privacy policy','Lumen Notes','How long are deleted notes kept?',[
 ['Deleted notes','Deleted notes are kept in the recycle bin for 14 days. Emptying the bin removes them immediately.'],
 ['Export','Choose Export in account settings to download your notes in Markdown format.']]],
 ['Event rules','Lantern Festival','Can I transfer my festival ticket?',[
 ['Ticket transfers','You can transfer a festival ticket once through the booking page, until noon on the day before the event.'],
 ['Entry','Show your ticket at the east gate from 4 pm. Re-entry requires a wristband.']]],
 ['Studio membership','Kiln Workshop','How do I reserve a pottery wheel?',[
 ['Wheel bookings','Reserve a pottery wheel on the studio calendar up to seven days ahead. Each booking lasts 90 minutes.'],
 ['Storage','Label unfinished pieces with your name and collection date. The studio keeps pieces on the drying shelf for three weeks.']]]
].map(([title,name,question,sections],i)=>({document_id:'sample-'+i,is_synthetic:true,document_title:name+' · '+title,filename:name+'.md',question,sections:sections.map(([section_title,content],j)=>({section_title,content,section_number:String(j+1),depth:2}))}));
