// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract TodoList {
    uint public taskCount = 0;

    struct Task {
        uint id;
        string content;
        bool completed;
    }

    mapping(uint => Task) public tasks;

    function createTask(string memory _content) public {
        require(bytes(_content).length > 0, "Task cannot be empty");
        taskCount++;
        tasks[taskCount] = Task(taskCount, _content, false);
    }

    function toggleCompleted(uint _id) public {
        require(_id > 0 && _id <= taskCount, "Invalid id");
        tasks[_id].completed = !tasks[_id].completed;
    }
}
