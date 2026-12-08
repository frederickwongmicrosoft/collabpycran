<img width="1913" height="961" alt="image" src="https://github.com/user-attachments/assets/32ad4912-b193-45d0-ad4b-8625bc2b2210" />


**I use Node.js to handle server logic, incoming connections, and executes a python code in a real-time in the server's background, Next.js for handling all the web page structure which is Front End, Dynamic route management like unique URL spaces for each session, UI component rendering, and seamless API route integration, Socket.io for a real time based of Websocket between client and server, and Monaco as a syntax highlighting.**
## The Security System implemented :
```
1. I created a session isolation based on a random room ID, so each collaboration session uses a dynamic URL , so the user can only see or change the code if they have that spesific link, preventing data collisions between different user.
2. I created a process management, it's like ensuring there is only one active python process per room in the same time. If the user click the run button multiple times, the previous process will be immediately stopped ( inside server.js [ kill() ] ) before starting the new one to avoic the memory leak to the server.
3. The connection also encrypted because it is hosted in Render and connected to the Supabase, so all of the traffic whether for web pages or real-time ( Secure WebSocket/WSS) has already encrypted while the transit over the internet.
4. I also make the API Keys and the URL Supabase are not hardcoded into the source code that is uploaded to GitHub, instead, they are stored separately using environment variables ( .env / Enviroment variables in Render ), so it won't be exposed to public.
5. I also add the execution timeout in server.js to avoid the risk of the Infinite loop, the process will be stopped if the python runs above 10 seconds.
```
## Future plan for the improvement
```
I also thinking about the industrial scale architecture in the future, my plan is to make it execute the python into the Docker container to achieve complete security isolation through sandboxing.
```
## I'm using Render to generate a public URL
```
https://collabpycran.onrender.com
```
## HOW TO USE THIS WEB
```
1. You can just use this as the solo or group python compiler
2. You can click copy link on the top-right, and share to people you want to work with
3. You can type code inside this, and click run to see the output
4. You can download the python file by clicking Donwload .py on the top-right
```

## THE PURPOSE OF THIS WEB
```
This web is designed for the collaboration python programming project.
This is useful for teacher to teach student, so the student can type the code and the teacher can see it immediately.
I ( the developer ) was using this to do the first semester python project in my college with my groups.
```
