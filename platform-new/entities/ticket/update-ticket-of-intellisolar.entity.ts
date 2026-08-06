import { TicketPriority , TicketStatus } from "../../enums";

const TICKET_STATUSES = Object.values(TicketStatus);
const TICKET_PRIORITIES = Object.values(TicketPriority);

const updateTicketOfIntellisolarEntityFactory = (ExpressValidator:any)=>{
    const validations:any[]=[];

    ExpressValidator.uuidValidator([
        {
            name:"ticket_id",
            param:true,
            minLenght:36,
            maxLenght:36,
            message:"Invalid or missing ticket id."
        }
   ],validations),
   ExpressValidator.stringValidator([
        {
            name:"title",
            nullable:true,
            minLength:2,
            maxLength:255,
            message:"Title must be a string between 2 and 255 characters."
        },
        {
            name:"description",
            nullable:true,
            minLength:10,
            maxLength:5000,
            message:"Description must be a string between 10 and 5000 characters."
        },
        {
            name:"name",
            nullable:true,
            minLength:2,
            maxLength:30,
            message:"Name must be a string between 2 and 30 characters."
        },
        {
            name:"priority",
            nullable:true,
            customValidators:[
                (value:string)=>{
                    if(value && !TICKET_PRIORITIES.includes(value as any)) throw new Error('Invalid priority value');
                    return true;
                }
            ]
        },
        {
            name:"status",
            nullable:true,
            customValidators:[
                (value:string)=>{
                    if(value && !TICKET_STATUSES.includes(value as any)) throw new Error('Invalid status value');
                    return true;
                }
            ]
        }     
   ],validations),

   ExpressValidator.mobileNumberValidator([
        {
            name:"phone_number",
            nullable:true,
            message:"Missing or Invalid phone number."
        }
   ],validations),

   ExpressValidator.emailValidator([
        {
            name:"email",
            nullable:true,
            message:"Invalid or missing email."
        }
   ],validations);

   return validations;
}

export default updateTicketOfIntellisolarEntityFactory;
