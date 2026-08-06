import { TicketPriority , TicketStatus } from "../../enums";

const TICKET_STATUSES = Object.values(TicketStatus);
const TICKET_PRIORITIES = Object.values(TicketPriority);

const createTicketForRaptorEntityFactory = (ExpressValidator:any)=>{
    const validations:any[]=[];

    ExpressValidator.uuidValidator([
        {
            name:"ticket_id",
            mandatory:true,
            minLenght:36,
            maxLenght:36,
            message:"Invalid or missing ticket id."
        },
        {
            name:"assigned_to",
            mandatory:true,
            minLenght:36,
            maxLenght:36,
            message:"Invalid or missing assigned to id."
        },
        {
            name:"project_id",
            mandatory:true,
            minLenght:36,
            maxLenght:36,
            message:"Invalid or missing project id."
        },
        {
            name:"created_by",
            nullable:true,
            minLength:36,
            maxLenght:36,
            message:"Invalid or missing created by id."
        },
        {
            name:"attachments_ids.*",
            mandatory:true,
            minLenght:36,
            maxLenght:36,
            message:"Invalid or missing attachment id."
        },

   ],validations),
   ExpressValidator.stringValidator([
        {
            name:"title",
            mandatory:true,
            minLength:2,
            maxLength:255,
            message:"Title must be a string between 2 and 255 characters."
        },
        {
            name:"description",
            mandatory:true,
            minLength:10,
            maxLength:5000,
            message:"Description must be a string between 10 and 5000 characters."
        },
        {
            name:"name",
            mandatory:true,
            minLength:2,
            maxLength:30,
            message:"Name must be a string between 2 and 30 characters."
        },
        {
            name:"priority",
            customValidators:[
                (value:string)=>{
                    if(value && !TICKET_PRIORITIES.includes(value as any)) throw new Error('Invalid priority value');
                    return true;
                }
            ]
        },
        {
            name:"status",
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
            mandatory:true,
            message:"Missing or Invalid phone number."
        }
   ],validations),

   ExpressValidator.emailValidator([
        {
            name:"email",
            mandatory:true,
            message:"Invalid or missing email."
        }
   ],validations),

   ExpressValidator.arrayValidator([
        {
           name:"attachments_ids",
           nullable:true,
           minLength:1,
           maxLength:100,
           message:"Attachments ids must be a non-empty array."
        }
   ],validations);

   return validations;
}

export default createTicketForRaptorEntityFactory;
