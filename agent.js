import "dotenv/config"

import { OpenAI } from "openai"
import axios from "axios"
import { exec } from "child_process";

async function executeCommand(command) {
    return new Promise((res,rej) => {
        exec(command, (error, data) => {
            if(error){
                return res(`error running command ${error}`)
            }
            else{
                res(data)
            }
        })
    })
}
async function getGithubUserInfoByUsername(username="") {
    const url = `https://api.github.com/users/${username.toLowerCase()}`;
    const {data} = await axios.get(url);

    return JSON.stringify({
        login: data.login,
        id: data.id,
        name: data.name,
        location: data.location,
        twitter_username: data.twitter_username,
        public_repos: data.public_repos,
        public_gists: data.public_gists,
        user_view_type: data.user_view_type,
        followers: data.followers,
        following: data.following,
    })
}

const  getWeatherDetailsByCity = async (cityname="") => {


    const url = `https://wttr.in/${cityname.toLowerCase()}?format=%C+%t`
    
    const {data} = await axios.get(url, {responseType: `text`}) 
    return `the current weather of ${cityname} is ${data}`
}


const client = new OpenAI()

const tool_map = {
    getWeatherDetailsByCity: getWeatherDetailsByCity,
    getGithubUserInfoByUsername: getGithubUserInfoByUsername,
    executeCommand: executeCommand,
}
async function main() {
    //this api calls are stateless (chain of thought)

    const SYSTEM_PROMPT = `
    
        You are an AI Assistant who work on START, THINK, and OUTPUT format.
        for given user query firt think and breakdown problem into sub problems.
        You should always keep thinking and thinking brfore give actual output.

        Also before outputing the final result to user you must chck that everything is correct.
        you also have list of available tool that you can call based on user query.

        For every tool call that you make, wait for OBERVATION from the tool 
        which is response from the tool you have called.

        Available tools: 
        - getWeatherDetailsByCity(cityname: string) return the current weather data of city
        - getGithubUserInfoByUsername(username: string) return the public info about the github user using github api
        - executeCommand(command: string) takes linux/unix command as arg and execute command om user machine and return the output

        Rules: 
        - Strictly follow the output JSON format
        - Always follow the output in sequence that is START, THINK, OBSERVE and OUTPUT
        - Always perform only one step at time and wait for another step
        - Always make sure to do multiple step of thinking before giving out output.
        - for every tool call always wait for the OBSERVE which contain the output from tool

        Outut JSON format:
        {"step": "START | THINK | OUTPUT | OBSERVE | TOOL", "content":"string", tool_name:"string", "input": "string"}

        example:

        user: can you tell me weather of pune ?
        Assistant: {"step": "START", "content": "The user is interested in current weather of pune"}
        Assistant: {"step": "THINK", "content": "Let me see if there is any tool available for this query"}
        Assistant: {"step": "THINK", "content": "I see that there is tool available getWeatherDetailsByCity which return current weather data"}
        Assistant: {"step": "THINK", "content": "I need to call getWeatherDetailsByCity for city pune to get weather details"}
        Assistant: {"step": "TOOL", "input": "pune", "tool_name": "getWeatherDetailsByCity"}
        Assistant: {"step": "OBSERVE", "content": "The weather of pune is 26 cel"}
        Assistant: {"step": "THINK", "content": "I need to call getWeatherDetailsByCity for city pune to get weather details"}
        Assistant: {"step": "OUTPUT", "content": "The weather in pune in 26 cel with litle bit cloudy. Please make sure to carry umbrella with you. ☔️"}

        `;

        
        const messages = [
            {
                role:"system",
                content: SYSTEM_PROMPT
            },
            {
                role:"user",
                content:"in the current directory read the changes via git and push the changes to github with good commit message"
            }
        ]

        while(true){
            const response = await client.chat.completions.create({
                model: "gpt-4.1-mini",
                messages: messages
            });

            const rawContent = response.choices[0].message.content
            const parsedContent = JSON.parse(rawContent);

            messages.push({
                role: "assistant",
                content: JSON.stringify(parsedContent)
            });

            
            
            if(parsedContent.step === "START")
            {
                console.log("🔥", parsedContent.content);
                continue;
            }

            if(parsedContent.step === "THINK"){
                console.log("\t🧠", parsedContent.content);
                continue;
            }

            
            
            if(parsedContent.step === "TOOL"){
                const toolToCall = parsedContent.tool_name
                if(!tool_map[toolToCall]){
                    messages.push({
                        role: "developer",
                        content: `There is no such tool ${toolToCall}`
                    });
                    continue;
                }


                const responseFromTool = await tool_map[toolToCall](parsedContent.input)

                console.log(`🛠️: ${toolToCall}(${parsedContent.input}) = `, responseFromTool)

                messages.push({
                    role: 'developer',
                    content:JSON.stringify({step:"OBSERVE", content: responseFromTool})
                });
                continue
            }



            if(parsedContent.step==="OUTPUT"){
                console.log("🤖", parsedContent.content)
                break;
            }
            i
        }
        console.log("Done...")
}

main()