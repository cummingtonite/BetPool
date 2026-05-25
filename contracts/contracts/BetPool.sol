// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BetPool {
    enum Outcome { None, OptionA, OptionB }

    struct Bet {
        address creator;
        string question;
        string optionA;
        string optionB;
        uint256 totalA;
        uint256 totalB;
        uint256 deadline;
        Outcome result;
        bool resolved;
        uint256 createdAt;
    }

    Bet[] public bets;
    mapping(uint256 => mapping(address => uint256)) public stakesA;
    mapping(uint256 => mapping(address => uint256)) public stakesB;
    mapping(uint256 => mapping(address => bool)) public claimed;
    mapping(address => uint256[]) private myBets;

    function create(string calldata question, string calldata optionA, string calldata optionB, uint256 durationHours) external returns (uint256) {
        uint256 id = bets.length;
        bets.push(Bet(msg.sender, question, optionA, optionB, 0, 0, block.timestamp + durationHours * 1 hours, Outcome.None, false, block.timestamp));
        myBets[msg.sender].push(id);
        return id;
    }

    function stakeA(uint256 id) external payable {
        Bet storage b = bets[id];
        require(!b.resolved, "Resolved");
        require(block.timestamp < b.deadline, "Ended");
        require(msg.value > 0, "Amount required");
        stakesA[id][msg.sender] += msg.value;
        b.totalA += msg.value;
    }

    function stakeB(uint256 id) external payable {
        Bet storage b = bets[id];
        require(!b.resolved, "Resolved");
        require(block.timestamp < b.deadline, "Ended");
        require(msg.value > 0, "Amount required");
        stakesB[id][msg.sender] += msg.value;
        b.totalB += msg.value;
    }

    function resolve(uint256 id, Outcome outcome) external {
        Bet storage b = bets[id];
        require(b.creator == msg.sender, "Not creator");
        require(block.timestamp >= b.deadline, "Not ended");
        require(!b.resolved, "Already resolved");
        require(outcome != Outcome.None, "Invalid outcome");
        b.resolved = true;
        b.result = outcome;
    }

    function claim(uint256 id) external {
        Bet storage b = bets[id];
        require(b.resolved, "Not resolved");
        require(!claimed[id][msg.sender], "Already claimed");
        claimed[id][msg.sender] = true;
        uint256 total = b.totalA + b.totalB;
        uint256 payout = 0;
        if (b.result == Outcome.OptionA && stakesA[id][msg.sender] > 0) {
            payout = (stakesA[id][msg.sender] * total) / b.totalA;
        } else if (b.result == Outcome.OptionB && stakesB[id][msg.sender] > 0) {
            payout = (stakesB[id][msg.sender] * total) / b.totalB;
        }
        require(payout > 0, "Nothing to claim");
        payable(msg.sender).transfer(payout);
    }

    function getBet(uint256 id) external view returns (Bet memory) { return bets[id]; }
    function getMyBets() external view returns (uint256[] memory) { return myBets[msg.sender]; }
    function totalBets() external view returns (uint256) { return bets.length; }
}
