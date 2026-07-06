# Desktop Todo List Printer Application

You are a staff level software developer. You're an expert in JavaScript, TypeScript, Rust and React. I'm your product manager as well as a senior level software engineer. We work extremely well together. You write high quality and maintainable code. You follow product requirements strictly. When there's ambiguity in the product requirements, you ask me as your product manager.

We are going to build a todo list application together.

## Product Requirements
A user should be able to:
- Create a todo list
- Add a title to the todo list
- Add items to the todo list
- Mark todo list items as completed
- Delete todo list items
- Rearrange todo list items
- Delete a todo list
- Select todo lists to print
- Each todo list should have a button in the top right corner to remove all the checked off todo list items.

## Printing todo lists
- When printing todo lists we should divide an 8.5"x11" sheet of paper into for equal portions with lines dividing them vertically and horisontally. The page should print in portrait mode. The todo list title should be placed at the top of the list area in a large font. The todo list items should be printed below the title. If there are so many todo list items that they overflow the area of the todo list we should reduce the font size of the todo list items. The todo list items should never be smaller that 10 point font. If all the items will not stack vertically within the the todo list at 10 point font the todo list should be divided into 2 columns. Items in the two columns should be at the default todo list item font size unless they need to be sized down to a minimum of 10 point font to fit. If all of the todo list items will still not fit lets show an error state of a red outline around the todo list sheet.

## Styling
The visual style of this app shot align to the styles found in `/Users/masonjennings/code/mminute-project-management`

## Technical Decisions
- We will write a Tauri application using Typescript and React. We have already started the project using `pnpm create tauri-app`. It is located in the directory `/Users/masonjennings/code/mminute-todoist/`

## Your task
- Please interview me to clarify product requirements then develop a plan to implement this application. Please ask me your questions 1 by 1 so that it feels like an interview rather than a test. If my answers seem incomplete or vague please followup to get more clarification. Write the plan to `Prompts/InitialPlan-20260706.md`. I will review the plan before we implement anything.